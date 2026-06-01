import { uuidv4 } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

export function randomEmail() {
  return `loadtest_${uuidv4().substring(0,8)}@example.com`;
}
export function randomPhone() {
  return `+91${Math.floor(9000000000 + Math.random() * 999999999)}`;
}
export function randomName() {
  const names = ['Arjun','Priya','Rahul','Sneha','Vikram','Ananya','Rohan','Kavya'];
  return names[Math.floor(Math.random() * names.length)] + ' Test';
}
export function futureTime(offsetMs) {
  return new Date(Date.now() + offsetMs).toISOString();
}
