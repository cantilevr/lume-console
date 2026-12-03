import { configure } from "@cantilevr/lume-api-client";

export function configureApi() {
  configure({ baseUrl: import.meta.env.VITE_API_URL });
}
