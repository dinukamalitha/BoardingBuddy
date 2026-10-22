/** Demo accounts for mock mode (safe to import on the client). */
export const MOCK_USERS = {
  student: "5b1e7c1a-2f4d-4a8e-9c3b-1d2e3f4a5b6c",
  student2: "6c2f8d2b-3a5e-4b9f-8d4c-2e3f4a5b6c7d",
  landlord: "7d3a9e3c-4b6f-4c0a-9e5d-3f4a5b6c7d8e",
  landlord2: "8e4b0f4d-5c7a-4d1b-8f6e-4a5b6c7d8e9f",
  admin: "9f5c1a5e-6d8b-4e2c-9a7f-5b6c7d8e9f0a",
} as const;

export const DEMO_ACCOUNTS = [
  { userId: MOCK_USERS.student, name: "Nimali Perera", role: "Student", blurb: "Search rooms near University of Colombo and write reviews." },
  { userId: MOCK_USERS.landlord, name: "Kasun Silva", role: "Landlord", blurb: "Manage listings, upload photos and publish within 2km." },
  { userId: MOCK_USERS.admin, name: "Admin Team", role: "Admin", blurb: "Work the flagged review queue and manage universities." },
] as const;
