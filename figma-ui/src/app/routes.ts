import { createBrowserRouter } from "react-router";
import { Shell } from "./ui";
import Landing from "./Landing";
const auth = async () => ({ Component: (await import("./Pages")).Auth });
const info = async () => ({ Component: (await import("./Pages")).Info });

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Shell,
    children: [
      { index: true, Component: Landing },
      {
        path: "onboarding",
        lazy: async () => ({ Component: (await import("./Onboarding")).default }),
      },
      {
        path: "workspace/:section?",
        lazy: async () => ({ Component: (await import("./Workspace")).default }),
      },
      { path: "login", lazy: auth },
      { path: "signup", lazy: auth },
      { path: "reset-password", lazy: auth },
      ...["privacy", "terms", "contact", "*"].map((path) => ({ path, lazy: info })),
    ],
  },
]);
