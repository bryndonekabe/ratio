interface MetaFiles {
  // so we can track the id of the folder where it came from
  folderID: string
  // insta can give multiple follower files
  followerFiles: GoogleAppsScript.Drive.File[]
  followingFile: GoogleAppsScript.Drive.File | null
};

interface Relationship {
  username: string
  href: string
  timestamp: number
}

interface InstagramData {
  followers: Relationship[]
  following: Relationship[]
}

interface AppConfig {
  metaRootDir: string,
  recipientEmail: string
}

function toRelationship(rel: MetaRelationship): Relationship | null {
  const username = getUsername(rel);
  const item = rel.string_list_data[0];
  if (!username || !item) {
    return null;
  }
  return {
    username,
    href: item.href,
    timestamp: item.timestamp,
  };
}

function toInstagramData(files: MetaFiles): InstagramData {
  let followers: Relationship[] = []
  let following: Relationship[] = []

  for(let file of files.followerFiles){
    const metaFollowers: MetaFollowers = JSON.parse(file.getBlob().getDataAsString())
    for(const metaFollower of metaFollowers){
      let rel: Relationship | null = toRelationship(metaFollower)
      if(rel) followers.push(rel)
    }
  }

  if (files.followingFile){
    const metaFollowing : MetaFollowing= JSON.parse(files.followingFile.getBlob().getDataAsString())
    for(const metaFollowed of metaFollowing.relationships_following){
      let rel: Relationship | null = toRelationship(metaFollowed)
      if(rel) following.push(rel)
    }
  }

  return {followers: followers, following: following}
}

// the meat; returns a list of people *you* follow who don't follow you back
function getUnreciprocated(data: InstagramData): Relationship[] {
  // get quick lookup table of all people who follow you
  let follower_hash: Set<string> = new Set(data.followers.map(
    (f) => f.username.toLowerCase()))

  // filters for all following who aren't in followers
  // ie, returns all people you follow, who don't follow you
  return data.following.filter(
    (f) => !follower_hash.has(f.username.toLowerCase())
  )
}

function emailBody(data: InstagramData): string {
  const nonFollowers : Relationship[] = getUnreciprocated(data)
  const header = [
    `Followers: ${data.followers.length}`,
    `Following: ${data.following.length}`,
    `Not following back: ${nonFollowers.length}`,
    `Ratio: ${data.followers.length / data.following.length}`
  ].join(" | ")

  // sort by longest long-term non-followers
  const sorted = [...nonFollowers].sort((a, b) => a.timestamp - b.timestamp);

  const list: string = sorted.map(
    (user) => {
      const date = new Date(user.timestamp * 1000).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      return `- ${user.username} (${user.href})`
    }
  ).join("\n")

  return `${header}\n\nAccounts not following you back:\n\n${list}`;
}

// this function gets the followers_*.json and the following.json
// we take in a MetaFiles object so we can recurse
function scanFolder(folder: GoogleAppsScript.Drive.Folder, result: MetaFiles): void {
  // this is a regex because it is followers_*.json, where star is any integer
  const followersFileRegex = /^followers_\d+\.json$/
  const followingFileName = "following.json"

  const files = folder.getFiles()
  while(files.hasNext()){
    const next = files.next()
    const name: string = next.getName()

    if(name == followingFileName){
      result.followingFile = next
    } else if (followersFileRegex.test(name)){
      result.followerFiles.push(next)
    }
  }

  // Recurse into nested folders (e.g., connections/followers_and_following/)
  const childFolders = folder.getFolders();
  while (childFolders.hasNext()) {
    scanFolder(childFolders.next(), result);
  }
}

// returns the most recent files Meta uploaded on Drive 
function getMetaFiles(rootDirectoryName :string): MetaFiles | null {
  const rootIter: GoogleAppsScript.Drive.FolderIterator | null = DriveApp.getFoldersByName(rootDirectoryName)
  if(!rootIter.hasNext()){
    Logger.log(`Folder ${rootDirectoryName} not found.`)
    return null
  }

  const rootFolder: GoogleAppsScript.Drive.Folder = rootIter.next()
  const subFolders: GoogleAppsScript.Drive.FolderIterator = rootFolder.getFolders()

  let latestFolder: GoogleAppsScript.Drive.Folder | null = null
  let latestCreated: number = 0

  // now, just get the most recent subfolder based on creation data
  if(!subFolders.hasNext()){
    Logger.log(`No subfolders created in ${rootDirectoryName}`)
    return null
  }

  while(subFolders.hasNext()){
    const next = subFolders.next()
    const time = next.getDateCreated().getTime()
    if(time > latestCreated){
      latestCreated = time
      latestFolder = next
    }
  }

  if(!latestFolder){
    Logger.log(`Sub folder in ${rootDirectoryName} unable to be obtained for some reason.`)
    return null
  }

  // now we've got the latest folder, so just get all the files we need
  let files: MetaFiles = {folderID: latestFolder.getId(), followerFiles: [], followingFile: null}
  scanFolder(latestFolder, files);
  if(files.followerFiles.length == 0 || !files.followingFile){
    Logger.log("Either missing followers file or following file in most recent export.")
    return null
  }
  return files
}

function getConfig(): AppConfig {
  const props = PropertiesService.getScriptProperties();
  const metaRootDir = props.getProperty("RATIO_META_ROOT_DIR");
  const recipientEmail = props.getProperty("RATIO_RECIPIENT_EMAIL");

  if (!metaRootDir || !recipientEmail) {
    throw new Error(
      "Missing Script Properties: please set RATIO_META_ROOT_DIR and RATIO_RECIPIENT_EMAIL in Project Settings."
    );
  }

  return { metaRootDir, recipientEmail };
}

function main(): void {
  const config: AppConfig = getConfig()

  let files: MetaFiles | null = getMetaFiles(config.metaRootDir)
  if(!files){
    Logger.log(`Error obtaining files uploaded by Meta`)
    return
  }

  const FOLDER_PROP = "RATIO_LAST_FOLDER_ID"
  // Skip if this daily folder was already processed
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(FOLDER_PROP) === files.folderID) {
    Logger.log("Latest export already processed.");
    return;
  }

  const instagramData = toInstagramData(files)


  // send an email to the user
  MailApp.sendEmail(config.recipientEmail, "Your Instagram Ratio", emailBody(instagramData))

  // set the properties to the id just processed
  // this way, we only send one email until another folder is posted
  props.setProperty(FOLDER_PROP, files.folderID)
}

function init(): void {
  // 1. Validate that Script Properties are configured first
  getConfig();

  // 2. Clear any existing triggers for 'main' to prevent duplicates
  for (const trigger of ScriptApp.getProjectTriggers()) {
    if (trigger.getHandlerFunction() === "main") {
      ScriptApp.deleteTrigger(trigger);
    }
  }

  // 3. Create the 2-hour recurring trigger
  ScriptApp.newTrigger("main")
    .timeBased()
    .everyHours(2)
    .create();

  Logger.log("6-hour trigger installed. Running initial check...");

  // 4. Execute the first run immediately
  main();
}
