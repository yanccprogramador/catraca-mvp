export type Role = "participant" | "organizer";

export type PublicUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
};

export type UserRecord = PublicUser & {
  passwordHash: string;
};
