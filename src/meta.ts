// get the username of a relationship entry
function getUsername(rel: MetaRelationship): string | null {
  // is either title or string_list_data[0].value
  // note: when title isn't present, it is ("") which is *falsy* but not nullish
  return rel.title || rel.string_list_data[0]?.value || null
}
