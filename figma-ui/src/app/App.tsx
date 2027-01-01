import { RouterProvider } from "react-router";
import { router } from "./routes";
import { AccountProvider } from "./store";

export default function App() {
  return (
    <AccountProvider>
      <RouterProvider router={router} />
    </AccountProvider>
  );
}
