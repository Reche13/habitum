export const routes = {
  home: "/",
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  today: "/today",
  habit: (habitId: string) => `/habits/${habitId}`,
  progress: "/progress",
  world: "/world",
  settings: "/settings",
} as const;
