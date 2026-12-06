export type WeatherTheme = {
  gradient: [string, string, string];
  orbPrimary: string;
  orbSecondary: string;
  cardBg: string;
  cardBorder: string;
  pillBg: string;
  pillActiveBg: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
};

const BASE_TOKENS = {
  cardBg: "rgba(15, 23, 42, 0.22)",
  cardBorder: "rgba(255, 255, 255, 0.18)",
  pillBg: "rgba(255, 255, 255, 0.14)",
  pillActiveBg: "rgba(255, 255, 255, 0.28)",
  textPrimary: "#FFFFFF",
  textSecondary: "rgba(255, 255, 255, 0.78)",
  textMuted: "rgba(255, 255, 255, 0.54)",
};

export function getWeatherTheme(code?: number, isDay = true): WeatherTheme {
  if (code === undefined) {
    return {
      ...BASE_TOKENS,
      gradient: ["#0F172A", "#1E3A5F", "#2B5B84"],
      orbPrimary: "rgba(96, 165, 250, 0.24)",
      orbSecondary: "rgba(167, 139, 250, 0.18)",
      accent: "#7DD3FC",
    };
  }

  // Thunderstorm
  if (code >= 95) {
    return {
      ...BASE_TOKENS,
      gradient: ["#121329", "#242147", "#362F63"],
      orbPrimary: "rgba(250, 204, 21, 0.14)",
      orbSecondary: "rgba(129, 140, 248, 0.20)",
      accent: "#FDE047",
    };
  }

  // Snow / Snow showers
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    return isDay
      ? {
          ...BASE_TOKENS,
          gradient: ["#2D4A6B", "#4B6E91", "#7194B8"],
          orbPrimary: "rgba(224, 242, 254, 0.22)",
          orbSecondary: "rgba(147, 197, 253, 0.18)",
          accent: "#BAE6FD",
        }
      : {
          ...BASE_TOKENS,
          gradient: ["#0E182B", "#1A2B47", "#2A4166"],
          orbPrimary: "rgba(186, 230, 253, 0.16)",
          orbSecondary: "rgba(96, 165, 250, 0.14)",
          accent: "#BAE6FD",
        };
  }

  // Drizzle / Rain / Showers
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return isDay
      ? {
          ...BASE_TOKENS,
          gradient: ["#19324D", "#284B6E", "#3B668F"],
          orbPrimary: "rgba(125, 211, 252, 0.18)",
          orbSecondary: "rgba(56, 189, 248, 0.14)",
          accent: "#7DD3FC",
        }
      : {
          ...BASE_TOKENS,
          gradient: ["#08101E", "#111F36", "#1C3252"],
          orbPrimary: "rgba(56, 189, 248, 0.14)",
          orbSecondary: "rgba(99, 102, 241, 0.14)",
          accent: "#7DD3FC",
        };
  }

  // Fog
  if (code >= 45 && code <= 48) {
    return isDay
      ? {
          ...BASE_TOKENS,
          gradient: ["#334652", "#4E6573", "#6A8291"],
          orbPrimary: "rgba(226, 232, 240, 0.2)",
          orbSecondary: "rgba(148, 163, 184, 0.18)",
          accent: "#CBD5E1",
        }
      : {
          ...BASE_TOKENS,
          gradient: ["#111921", "#1E2B36", "#2B3C4A"],
          orbPrimary: "rgba(148, 163, 184, 0.16)",
          orbSecondary: "rgba(100, 116, 139, 0.14)",
          accent: "#CBD5E1",
        };
  }

  // Partly cloudy / Overcast
  if (code >= 1 && code <= 3) {
    return isDay
      ? {
          ...BASE_TOKENS,
          gradient: ["#1D4E89", "#346CB0", "#5590CF"],
          orbPrimary: "rgba(255, 255, 255, 0.2)",
          orbSecondary: "rgba(147, 197, 253, 0.18)",
          accent: "#93C5FD",
        }
      : {
          ...BASE_TOKENS,
          gradient: ["#0D1429", "#1B2848", "#2B3D66"],
          orbPrimary: "rgba(148, 163, 184, 0.16)",
          orbSecondary: "rgba(99, 102, 241, 0.14)",
          accent: "#CBD5E1",
        };
  }

  // Clear sky
  return isDay
    ? {
        ...BASE_TOKENS,
        gradient: ["#1552B5", "#2773D6", "#4BA1F2"],
        orbPrimary: "rgba(253, 224, 71, 0.22)",
        orbSecondary: "rgba(186, 230, 253, 0.22)",
        accent: "#FDE68A",
      }
    : {
        ...BASE_TOKENS,
        gradient: ["#070B1E", "#111A3D", "#1E2D61"],
        orbPrimary: "rgba(165, 180, 252, 0.18)",
        orbSecondary: "rgba(96, 165, 250, 0.15)",
        accent: "#C7D2FE",
      };
}

export function formatTemp(celsius: number, unit: "C" | "F"): number {
  return Math.round(unit === "C" ? celsius : (celsius * 9) / 5 + 32);
}
