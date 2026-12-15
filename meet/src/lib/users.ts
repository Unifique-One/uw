import { scryptSync, timingSafeEqual } from 'crypto';
import { readFileSync } from 'fs';

export type MeetUser = {
  username: string;
  name: string;
  role: string;
  salt: string;
  hash: string;
};

const USERS_FILE = process.env.MEET_USERS_FILE || '/opt/unifique/meet/config/users.json';

export function getMeetUser(username: string): MeetUser | null {
  try {
    const users = JSON.parse(readFileSync(USERS_FILE, 'utf8')) as MeetUser[];
    return users.find((user) => user.username === username) || null;
  } catch {
    return null;
  }
}

export function verifyUserPassword(user: MeetUser, password: string): boolean {
  try {
    const expected = Buffer.from(user.hash, 'hex');
    const actual = scryptSync(password, user.salt, expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
