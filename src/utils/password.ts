/**
 * Strong temporary password for staff-set member passwords: 16 characters
 * from an unambiguous alphabet (no 0/O, 1/l/I), grouped in fours with
 * dashes (19 characters), using the browser's cryptographic random source.
 * Same shape as MemberPasswordService::generate() on the server.
 */
export const generatePassword = (): string => {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  const limit = 256 - (256 % alphabet.length) // reject biased bytes
  const out: string[] = []
  while (out.length < 16) {
    const bytes = crypto.getRandomValues(new Uint8Array(32))
    for (const b of bytes) {
      if (b < limit && out.length < 16)
        out.push(alphabet[b % alphabet.length])
    }
  }

  return out.join('').match(/.{4}/g)!.join('-')
}
