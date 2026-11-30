import { test, expect, type Page } from '@playwright/test'
const password = 'StrongTestPassword1!'
let adminEmail = 'browser-admin@example.com'
test.beforeEach(async ({}, info) => {
  const titles = [
    'guards, refresh restoration, guest-only login, and logout',
    'reference management views, temporary passwords, verification, and permission enforcement',
    'recovery forms, mobile navigation, and reference theme tokens',
    'direct grants, membership dialogs, account editing and enable/disable',
    'consent and multipart profile pictures use the configured API',
  ]
  adminEmail = `browser-admin-${info.project.name}-${titles.indexOf(info.title)}@example.com`
})
async function login(page: Page, email = adminEmail, secret = password) {
  await page.goto('/login')
  await page.getByLabel('Username', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(secret)
  await page.getByRole('button', { name: 'Login', exact: true }).click()
}
async function tokenFor(email: string, subject: string) {
  const data = (await (
    await fetch(`${process.env.TEST_MAILPIT_URL}/api/v1/messages`)
  ).json()) as {
    messages: { ID: string; Subject: string; To: { Address: string }[] }[]
  }
  const item = data.messages.find(
    (message) =>
      message.Subject === subject &&
      message.To.some((to) => to.Address === email),
  )!
  const message = (await (
    await fetch(`${process.env.TEST_MAILPIT_URL}/api/v1/message/${item.ID}`)
  ).json()) as { Text: string }
  return new URL(message.Text.match(/https?:\/\/\S+/)![0]).searchParams.get(
    'token',
  )!
}
test('guards, refresh restoration, guest-only login, and logout', async ({
  page,
}) => {
  await page.goto('/users')
  await expect(page).toHaveURL(/\/login\?returnTo=/)
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await login(page)
  await expect(page).toHaveURL(/\/users/)
  await expect(
    page.getByRole('button', { name: 'Add user', exact: true }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Add user', exact: true }),
  ).toBeVisible()
  await page.goto('/login')
  await expect(page).toHaveURL(/\/users/)
  // Expire just the access layer; the browser refresh cookie must restore the session.
  const context = page.context()
  const cookies = await context.cookies()
  const access = cookies.find((cookie) => cookie.name === 'next_access_token')
  if (access) {
    await context.clearCookies({ name: 'next_access_token' })
    await page.reload()
    await expect(page).toHaveURL(/\/users/)
    await expect(
      page.getByRole('button', { name: 'Add user', exact: true }),
    ).toBeVisible()
  }
  await page.getByRole('button', { name: 'Log out', exact: true }).click()
  await expect(page).toHaveURL(/\/login/)
  await page.goto('/permissions')
  await expect(page).toHaveURL(/\/login/)
})
test('reference management views, temporary passwords, verification, and permission enforcement', async ({
  page,
  browser,
}, info) => {
  const key = `${info.project.name}-${Date.now()}`
  const email = `${key}@example.com`
  const roleName = `Readers ${key}`
  await login(page)
  await expect(page).toHaveURL(/\/users/)
  await page.getByRole('link', { name: 'Permissions', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Permissions', exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Add role', exact: true }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Role name', { exact: true }).fill(roleName)
  await dialog
    .getByRole('checkbox', { name: 'users.read', exact: true })
    .check()
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).not.toBeVisible()
  for (const name of ['Grid view', 'Table view', 'List view']) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(
      page.getByRole('main').getByText(roleName, { exact: true }).first(),
    ).toBeVisible()
  }
  await page.getByRole('link', { name: 'Users', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Users', exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Add user', exact: true }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('First name', { exact: true }).fill(`Member ${key}`)
  await dialog.getByLabel('Email', { exact: true }).fill(email)
  await dialog
    .getByRole('button', { name: 'Generate password', exact: true })
    .click()
  const temporary = await dialog
    .getByLabel('Initial password', { exact: true })
    .inputValue()
  expect(temporary).toHaveLength(20)
  expect(temporary).toMatch(/[A-Z]/)
  expect(temporary).toMatch(/[a-z]/)
  expect(temporary).toMatch(/[0-9]/)
  expect(temporary).toMatch(/[^A-Za-z0-9]/)
  await dialog
    .getByRole('textbox', { name: 'Search roles', exact: true })
    .fill(roleName)
  await dialog.getByRole('checkbox', { name: roleName, exact: true }).check()
  await dialog.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(dialog).not.toBeVisible()
  await page.getByRole('textbox', { name: 'Search', exact: true }).fill(email)
  await expect(page).toHaveURL(
    new RegExp(
      'q=' + encodeURIComponent(email).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    ),
  )
  await expect(
    page.getByRole('main').getByText(`Member ${key}`, { exact: true }).first(),
  ).toBeVisible()
  const memberContext = await browser.newContext({
    baseURL: info.project.use.baseURL as string,
  })
  const member = await memberContext.newPage()
  await login(member, email, temporary)
  await expect(member).toHaveURL(/\/change-password/)
  await member.goto('/users')
  await expect(member).toHaveURL(/\/change-password/)
  await member.getByLabel('Current password', { exact: true }).fill(temporary)
  await member
    .getByLabel('New password', { exact: true })
    .fill('ChangedPassword2!')
  await member
    .getByLabel('Confirm password', { exact: true })
    .fill('ChangedPassword2!')
  await member
    .getByRole('button', { name: 'Update password', exact: true })
    .click()
  await expect(member).toHaveURL(/\/login/)
  await login(member, email, 'ChangedPassword2!')
  await expect(member).toHaveURL(/\/users/)
  await expect(
    member.getByRole('button', { name: 'Add user', exact: true }),
  ).toHaveCount(0)
  await member.goto('/permissions')
  await expect(member).toHaveURL(/\/users/)
  // Remove the reader grant through the real API. Fresh navigation must revoke page access.
  const auth = {
    Authorization: `Bearer ${process.env.BROWSER_ADMIN_TOKEN}`,
    'Content-Type': 'application/json',
  }
  const found = await (
    await fetch(
      `${process.env.BROWSER_API_URL}/api/users?search=${encodeURIComponent(email)}`,
      { headers: auth },
    )
  ).json()
  const userId = found.users[0].Id
  await fetch(
    `${process.env.BROWSER_API_URL}/api/permissions/users/${userId}/roles`,
    { method: 'PUT', headers: auth, body: JSON.stringify({ RoleIds: [] }) },
  )
  await member.reload()
  await expect(member).toHaveURL(/\/forbidden/)
  await expect(
    member.getByText('Access restricted', { exact: true }),
  ).toBeVisible()
  await memberContext.close()
  // Details and deletion keep the POS dialogs and operate on basic account data.
  await page
    .getByRole('main')
    .getByText(`Member ${key}`, { exact: true })
    .first()
    .click()
  dialog = page.getByRole('dialog')
  await expect(
    dialog.getByText('Email verified', { exact: true }),
  ).toBeVisible()
  await dialog
    .getByRole('button', { name: 'Close', exact: true })
    .last()
    .click()
  await page
    .getByRole('button', { name: `Actions for Member ${key}`, exact: true })
    .click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(dialog).not.toBeVisible()
  await expect(
    page.getByRole('main').getByText('No users found.', { exact: true }),
  ).toBeVisible()
})
test('recovery forms, mobile navigation, and reference theme tokens', async ({
  page,
}, info) => {
  const registrationEmail = `signup-${info.project.name}-${Date.now()}@example.com`
  const registered = await fetch(
    `${process.env.BROWSER_API_URL}/api/auth/register`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: registrationEmail, password }),
    },
  )
  expect(registered.status).toBe(202)
  const verification = await tokenFor(registrationEmail, 'Verify your email')
  await page.goto(`/verify-email?token=${encodeURIComponent(verification)}`)
  await page.getByRole('button', { name: 'Verify email', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('verified')
  await page.goto('/forgot-password')
  await page.getByLabel('Email', { exact: true }).fill('missing@example.com')
  await page
    .getByRole('button', { name: 'Send reset link', exact: true })
    .click()
  await expect(page.getByRole('status')).toContainText('eligible')
  await page.goto('/reset-password')
  await expect(
    page.getByRole('button', { name: 'Update password', exact: true }),
  ).toBeDisabled()
  await login(page)
  await expect(page).toHaveURL(/\/users/)
  await page.getByRole('button', { name: 'Toggle theme', exact: true }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.screenshot({
    path: `test-results/${info.project.name}-desktop-dark.png`,
    fullPage: true,
    animations: 'disabled',
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page
    .getByRole('button', { name: 'Toggle Sidebar', exact: true })
    .click()
  await expect(
    page.getByRole('link', { name: 'Permissions', exact: true }),
  ).toBeVisible()
  await page.screenshot({
    path: `test-results/${info.project.name}-mobile-dark.png`,
    fullPage: true,
    animations: 'disabled',
  })
})

test('direct grants, membership dialogs, account editing and enable/disable', async ({
  page,
}, info) => {
  await page.route('**/api/permissions/available?*', (route) => {
    const url = new URL(route.request().url())
    url.searchParams.set('pageSize', '3')
    return route.continue({ url: url.toString() })
  })
  const suffix = `${info.project.name}-${Date.now()}`
  const email = `assign-${suffix}@example.com`
  const roleName = `Assigned ${suffix}`
  const headers = {
    Authorization: `Bearer ${process.env.BROWSER_ADMIN_TOKEN}`,
    'Content-Type': 'application/json',
  }
  const created = await (
    await fetch(`${process.env.BROWSER_API_URL}/api/users`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        Email: email,
        Password: password,
        LastName: '',
        FirstName: `Assignment ${suffix}`,
      }),
    })
  ).json()
  const assigned = await fetch(
    `${process.env.BROWSER_API_URL}/api/permissions`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        Target: 'ROLE',
        Role: { Name: roleName },
        Permissions: ['users.read'],
      }),
    },
  )
  expect(assigned.ok).toBeTruthy()
  await login(page)
  await expect(page).toHaveURL(/\/users/)
  await page.getByRole('link', { name: 'Permissions', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Permissions', exact: true }),
  ).toBeVisible()
  await page.getByRole('tab', { name: 'Users', exact: true }).click()
  await page
    .getByRole('button', { name: 'Add user permissions', exact: true })
    .click()
  let dialog = page.getByRole('dialog')
  await dialog
    .getByRole('textbox', { name: 'Search users', exact: true })
    .fill(email)
  await dialog.getByRole('button').filter({ hasText: email }).click()
  await dialog
    .getByRole('checkbox', { name: 'permissions.read', exact: true })
    .check()
  await expect(
    dialog.getByRole('checkbox', { name: 'permissions.read', exact: true }),
  ).toBeChecked()
  await dialog
    .getByRole('button', { name: 'Load more permissions', exact: true })
    .click()
  await expect(
    dialog.getByRole('checkbox', { name: 'roles.read', exact: true }),
  ).toBeVisible()
  await expect(
    dialog.getByRole('checkbox', { name: 'permissions.read', exact: true }),
  ).toBeChecked()
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).not.toBeVisible()
  await page.getByRole('textbox', { name: 'Search', exact: true }).fill(email)
  await expect(page).toHaveURL(
    new RegExp(
      'q=' + encodeURIComponent(email).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    ),
  )
  await page
    .getByRole('main')
    .getByText(`Assignment ${suffix}`, { exact: true })
    .first()
    .click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Edit', exact: true }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('tab', { name: 'Roles', exact: true }).click()
  await dialog
    .getByRole('textbox', { name: 'Search roles to add', exact: true })
    .fill(roleName)
  await dialog
    .getByRole('button')
    .filter({ hasText: roleName })
    .filter({ hasText: 'Add' })
    .click()
  await expect(
    dialog.getByRole('button', { name: 'Remove', exact: true }),
  ).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(dialog).not.toBeVisible()
  const member = await (
    await fetch(`${process.env.BROWSER_API_URL}/api/users/${created.Id}`, {
      headers,
    })
  ).json()
  expect(
    member.userRoles.map(
      (binding: { role: { Name: string } }) => binding.role.Name,
    ),
  ).toContain(roleName)
  expect(
    member.userPermissions.map((row: { Permission: string }) => row.Permission),
  ).toContain('permissions.read')
  await page.getByRole('link', { name: 'Users', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Users', exact: true }),
  ).toBeVisible()
  await page.getByRole('textbox', { name: 'Search', exact: true }).fill(email)
  await expect(page).toHaveURL(
    new RegExp(
      'q=' + encodeURIComponent(email).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    ),
  )
  await page
    .getByRole('main')
    .getByText(`Assignment ${suffix}`, { exact: true })
    .first()
    .click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Disable', exact: true }).click()
  await expect(
    dialog.getByRole('button', { name: 'Enable', exact: true }),
  ).toBeVisible()
  await dialog.getByRole('button', { name: 'Enable', exact: true }).click()
  await expect(
    dialog.getByRole('button', { name: 'Disable', exact: true }),
  ).toBeVisible()
  await dialog.getByRole('button', { name: 'Edit', exact: true }).click()
  dialog = page.getByRole('dialog')
  await dialog
    .getByLabel('First name', { exact: true })
    .fill(`Updated ${suffix}`)
  await dialog.getByRole('button', { name: 'Update', exact: true }).click()
  await expect(dialog).not.toBeVisible()
  await expect(
    page
      .getByRole('main')
      .getByText(`Updated ${suffix}`, { exact: true })
      .first(),
  ).toBeVisible()
  await page
    .getByRole('main')
    .getByText(`Updated ${suffix}`, { exact: true })
    .first()
    .click()
  dialog = page.getByRole('dialog')
  page.once('dialog', (dialog) => dialog.accept())
  await dialog
    .getByRole('button', { name: 'Reset password', exact: true })
    .click()
  await expect(dialog.getByTestId('temporary-password')).toBeVisible()
  const resetPassword = await dialog
    .getByTestId('temporary-password')
    .textContent()
  expect(resetPassword!.length).toBeGreaterThan(16)
  page.once('dialog', (dialog) => dialog.accept())
  await dialog
    .getByRole('button', { name: 'Archive user', exact: true })
    .click()
  await expect(dialog).not.toBeVisible()
  await expect(
    page.getByRole('main').getByText('No users found.', { exact: true }),
  ).toBeVisible()
  await page.getByRole('tab', { name: 'Archived users', exact: true }).click()
  await page
    .getByRole('main')
    .getByText(`Updated ${suffix}`, { exact: true })
    .first()
    .click()
  dialog = page.getByRole('dialog')
  page.once('dialog', (dialog) => dialog.accept())
  await dialog
    .getByRole('button', { name: 'Restore user', exact: true })
    .click()
  await expect(dialog).not.toBeVisible()
  await page.getByRole('tab', { name: 'Active users', exact: true }).click()
  await expect(
    page
      .getByRole('main')
      .getByText(`Updated ${suffix}`, { exact: true })
      .first(),
  ).toBeVisible()

  // Add enough roles to span pages, then edit only the loaded assignments.
  const pagedRoleNames = Array.from(
    { length: 12 },
    (_, i) => `Paged ${suffix} ${String(i).padStart(2, '0')}`,
  )
  const pagedRoleIds: string[] = []
  for (const name of pagedRoleNames) {
    const response = await fetch(
      `${process.env.BROWSER_API_URL}/api/permissions`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          Target: 'ROLE',
          Role: { Name: name },
          Permissions: ['users.read'],
        }),
      },
    )
    expect(response.ok).toBeTruthy()
    pagedRoleIds.push((await response.json())[0].RoleId)
  }
  const rolesPath = `${process.env.BROWSER_API_URL}/api/permissions/users/${created.Id}/roles`
  expect(
    (
      await fetch(rolesPath, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          RoleIds: pagedRoleIds.slice(0, 11),
          Mode: 'add',
        }),
      })
    ).ok,
  ).toBeTruthy()
  // Reload after external setup so cached route state cannot race the tab selection.
  await page.goto(`/permissions?tab=user&q=${encodeURIComponent(email)}`)
  await expect(page.getByRole('heading',{name:'Permissions',exact:true})).toBeVisible()
  await expect(page.getByRole('tab',{name:'Users',exact:true})).toHaveAttribute('data-state','active')
  await page.getByRole('textbox', { name: 'Search', exact: true }).fill(email)
  await expect(page).toHaveURL((url) => url.searchParams.get('q') === email)
  await page
    .getByRole('main')
    .getByText(`Updated ${suffix}`, { exact: true })
    .first()
    .click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Edit', exact: true }).click()
  dialog = page.getByRole('dialog')
  await dialog.getByRole('tab', { name: 'Roles', exact: true }).click()
  await expect(
    dialog.getByRole('button', { name: 'Remove', exact: true }),
  ).toHaveCount(10)
  await dialog
    .getByText(pagedRoleNames[0]!, { exact: true })
    .locator('..')
    .getByRole('button', { name: 'Remove', exact: true })
    .click()
  await expect
    .poll(
      async () =>
        (await (await fetch(`${rolesPath}?pageSize=100`, { headers })).json())
          .total,
    )
    .toBe(11)
  await dialog
    .getByRole('button', { name: 'Load more assignments', exact: true })
    .click()
  await expect(
    dialog.getByRole('button', { name: 'Remove', exact: true }),
  ).toHaveCount(11)
  await expect(
    dialog.getByText(pagedRoleNames[10]!, { exact: true }),
  ).toBeVisible()
  await dialog
    .getByRole('textbox', { name: 'Search roles to add', exact: true })
    .fill(`Paged ${suffix}`)
  await dialog
    .getByRole('button', { name: 'Load more roles', exact: true })
    .click()
  await dialog
    .getByRole('button')
    .filter({ hasText: pagedRoleNames[11]! })
    .filter({ hasText: 'Add' })
    .click()
  await expect
    .poll(
      async () =>
        (await (await fetch(`${rolesPath}?pageSize=100`, { headers })).json())
          .total,
    )
    .toBe(12)
  const finalRoles = (
    await (await fetch(`${rolesPath}?pageSize=100`, { headers })).json()
  ).items.map((row: { RoleId: string }) => row.RoleId)
  expect(finalRoles).toEqual(expect.arrayContaining(pagedRoleIds.slice(1)))
  expect(finalRoles).not.toContain(pagedRoleIds[0])
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
})

test('consent and multipart profile pictures use the configured API', async ({page}, info) => {
  const loginResponse = page.waitForResponse(response => response.url().includes('/auth/login') && response.request().method() === 'POST')
  await login(page)
  await expect(page).toHaveURL(/\/users/)
  const loginBody = await (await loginResponse).json()
  const base = info.project.name === 'next' ? '/api' : `${process.env.BROWSER_API_URL}/api`
  const result = await page.evaluate(async ({base, token}) => {
    const headers: Record<string,string> = token ? {Authorization:`Bearer ${token}`} : {}
    const accepted = await fetch(`${base}/auth/accept-terms-policy`,{method:'POST',credentials:'include',headers:{...headers,'Content-Type':'application/json'},body:'{}'})
    const check = await (await fetch(`${base}/auth/check`,{credentials:'include',headers})).json()
    const data = new FormData()
    data.append('file',new File([new Uint8Array([137,80,78,71])],'profile.png',{type:'image/png'}))
    const upload = await fetch(`${base}/users/upload-profile-picture`,{method:'POST',credentials:'include',headers,body:data})
    const picture = await (await fetch(`${base}/users/${check.id}/profile-picture`,{credentials:'include',headers})).json()
    return {accepted:accepted.status,check,upload:upload.status,picture,visibleCookies:document.cookie}
  },{base,token:typeof loginBody.token === 'string' ? loginBody.token : undefined})
  expect(result.accepted).toBe(201)
  expect(result.check).toMatchObject({isTermsAccepted:true,isPrivacyAccepted:true})
  expect(result.upload).toBe(201)
  expect(result.picture.url).toContain('X-Amz-Signature')
  expect(result.visibleCookies).not.toMatch(/next_access_token|next_refresh_token|refreshToken/)
  const image = await page.request.get(result.picture.url)
  expect(image.ok()).toBeTruthy()
  expect((await image.body()).length).toBe(4)
})
