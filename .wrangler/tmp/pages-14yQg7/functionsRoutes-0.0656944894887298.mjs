import { onRequestPost as __api_analyze_artwork_ts_onRequestPost } from "/Users/akhmal/Desktop/AntigravityProject/etsymockup-studio/functions/api/analyze-artwork.ts"

export const routes = [
    {
      routePath: "/api/analyze-artwork",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_analyze_artwork_ts_onRequestPost],
    },
  ]