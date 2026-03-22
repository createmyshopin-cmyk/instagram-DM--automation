const GRAPH = "https://graph.facebook.com/v21.0"

export async function exchangeForLongLivedUserToken(
  shortLivedUserToken: string,
  appId: string,
  appSecret: string
): Promise<{ access_token: string; expires_in?: number } | null> {
  const url = new URL(`${GRAPH}/oauth/access_token`)
  url.searchParams.set("grant_type", "fb_exchange_token")
  url.searchParams.set("client_id", appId)
  url.searchParams.set("client_secret", appSecret)
  url.searchParams.set("fb_exchange_token", shortLivedUserToken)

  const res = await fetch(url.toString())
  const json = (await res.json()) as {
    access_token?: string
    expires_in?: number
    error?: { message: string }
  }
  if (!json.access_token) {
    return null
  }
  return { access_token: json.access_token, expires_in: json.expires_in }
}

export type PageAccount = { id: string; name?: string; access_token: string }

export async function fetchUserPages(
  userAccessToken: string
): Promise<PageAccount[]> {
  const url = new URL(`${GRAPH}/me/accounts`)
  url.searchParams.set("fields", "id,name,access_token")
  url.searchParams.set("access_token", userAccessToken)

  const res = await fetch(url.toString())
  const json = (await res.json()) as {
    data?: PageAccount[]
    error?: { message: string }
  }
  return json.data ?? []
}

export async function fetchInstagramBusinessAccountId(
  pageId: string,
  pageAccessToken: string
): Promise<{ igUserId: string | null; username: string | null }> {
  const url = new URL(`${GRAPH}/${pageId}`)
  url.searchParams.set("fields", "instagram_business_account{id,username}")
  url.searchParams.set("access_token", pageAccessToken)

  const res = await fetch(url.toString())
  const json = (await res.json()) as {
    instagram_business_account?: { id?: string; username?: string }
    error?: { message: string }
  }
  const ig = json.instagram_business_account
  return {
    igUserId: ig?.id ?? null,
    username: ig?.username ?? null,
  }
}
