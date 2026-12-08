# Ratio - A small script that allows you to optimize your Instagram followers / following ratio

This tool was created because I was sick of having to manually search through for all the people who have unreciprocated my follows, and it was killing my Instagram ratio. To many it may seem useless, but for a select few, an unsung hero.

All it does is allow you to set up a Google Apps recurring script, which reads from Meta Accounts Center data that is hooked up to your Google Drive. From there, you can receive emails and list out all of your unreciprocated follows in emails.

## Setup

### Meta Accounts Center
First, you've gotta hook up your Instagram following data to your Google Drive. Without this, Ratio can't access your data.

- Head to [Meta Accounts Center](https://accountscenter.instagram.com) and log in if you aren't already.
- Go to the "Your information and permissions section"
- Select "Export your information" -> "Export to an external service" -> Google Drive
- Next, choose how often you want Instagram to export your data, I'd recommend either Daily or Weekly, but it's up to you. Keep in mind that if you export more than just follow/following data, exporting daily could be *very* expensive on your Drive space.
- Connect to Drive via login
- Go to "Customize Information" and make sure "Followers and following" is checked, then click Save. I'd recommend you uncheck everything else, it's not relevant to the program, but you can keep them checked if you'd like. Again, doing that will increase the file size each export, and could potentially lose a lot of Drive storage.
- Go to "Date Range", choose "All Time", and click Save. If you don't want it to look at every single follower and following you've ever had, you can choose differently per your discretion.
- Make sure "Format" is JSON, *not* HTML
- Click "Start Export", it should take a few minutes

Eventually, a new folder starting with "meta" will appear in your Drive, take note of the full name of this folder.

### Deploy locally
For this, you need `npm` installed.

First, go to [Google Scripts](https://script.google.com/home/usersettangs) and flip Google Apps Script API to "On", then run this script:

```bash
git clone https://github.com/bryndonekabe/ratio.git
cd ratio
npm install
npm run setup
```

It should prompt you to login to Clasp (same Google account), then it'll compile Ratio. After this, it'll open a new Google Scripts App in your browser, go to that tab.

### Configuration
These are instructions you should follow while on the browser now:

- Go to the gear icon, then select "Script Properties"
- Add a script property called `RATIO_META_ROOT_DIR` and paste the meta directory name from Google Drive
- Create another property called `RATIO_RECIPIENT_EMAIL` and type in whatever email you would like to use to receive messages from Ratio.
- Select "Save script properties"
- Go back to the editor now, select `init` from the top dropdown and click "Run". This will prompt you to accept a myriad of permissions, accept them.

If all worked out, you should shortly receive an email! Furthermore, the initialization process set up a periodic timer, meaning Ratio will automatically message you, however quickly you set it up in Meta Accounts Center. Another plus, this list is in order from oldest following to newest, meaning it'll list out the people who have unfollowed you the longest, first.

## For developers
If you would like to fork this code to add stuff like capabilities, new features, or fix bugs, please do. I wrote this entire thing in like 3 hours with some help from Google and Gemini for questions I had, and this is far from being complete, in my opinion.

## Potential additional features

### Automatic unfollowing
The most glaring issue is that you have to manually unfollow everyone on the list who doesn't follow you. This is mainly due to Instagram's deprecation of certain API endpoints due to bots abusing the follow/unfollow feature. While there *are* many third-party sites that advertise unfollowing people en masse, they are largely violations of the terms of service, and so I can't advocate for or use them myself. But, if anyone wants to try, be my guest.

The most feasible thing would probably be using some sort of keyboard macro, which "takes control" of the mouse and keyboard to simulate human movement, and manually unfollow people, something like Playwright. I also think this violates TOS though, and it is also seemingly less feasible (but certainly doable, I'm just too lazy).

### Email formatting
This one is pretty simple, just give a `printf`-style way to format the emails that Ratio sends you. It could be a simple format string given in the script properties. This honestly will be implemented very soon.

### Account filtering
If I could easily add a way to filter accounts, or types of accounts, flagged by the user, so that they don't show up in the list (e.g. celebs, athletes, brands, content creators), this would be great. I could do it via script properties, but the issue is no one has the time to manually write out all of the people they don't want to unfollow.
