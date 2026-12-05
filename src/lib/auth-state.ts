export type AuthState = {
  status: "idle" | "success" | "error";
  message: string;
  redirect?: boolean;
};

export const emptyAuthState: AuthState = { status: "idle", message: "" };
