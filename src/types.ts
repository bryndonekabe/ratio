// defining the structure of the Meta Accounts center data
interface MetaListItem {
  href: string
  timestamp: number
  value?: string
}
interface MetaRelationship {
  title?: string
  media_list_data?: unknown[]
  string_list_data: MetaListItem[]
}

// followers_*.json
type MetaFollowers = MetaRelationship[]
// following.json
interface MetaFollowing {
  relationships_following: MetaRelationship[]
}
