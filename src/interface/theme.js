import { extendTheme } from "@mui/joy/styles";

const zhHans = [
  "'Noto Sans SC'",
  "'Noto Sans CJK SC'",
  "'Microsoft YaHei'",
  "'WenQuanYi Micro Hei'",
  "'PingFang SC'"
];

const fontMap = {
  "zh-Hans": zhHans,
  ja: [
    "'Noto Sans JP'",
    "'Noto Sans CJK JP'",
    "'Yu Gothic'",
    "'IPAGothic'",
    "'Hiragino Sans'",
    ...zhHans
  ]
};

const localeCombinator = (language, code = false) => {
  return [
    code ? "'Noto Sans Mono'" : "Inter",
    ...(fontMap[language] ?? []),
    code ? "'Consolas', 'DejaVu Sans Mono', 'Menlo'" : "var(--joy-fontFamily-fallback)",
    "sans-serif"
  ].join(", ");
};

const GlobalTheme = (language) => extendTheme({
  colorSchemes: {
    light: {
      palette: {
        scrollbarThumb: "#BEBEBE",
        background: {
          body: "#F5F7FA"
        }
      }
    }
  },
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 800,
      lg: 1000,
      xl: 1200
    },
  },
  radius: {
    sm: "4px"
  },
  typography: {
    h3: {
      letterSpacing: "0.02em"
    }
  },
  fontFamily: {
    display: localeCombinator(language),
    body: localeCombinator(language),
    code: localeCombinator(language, true)
  },
  fontSize: {
    editor: "var(--joy-fontSize-code)",
    code: "clamp(13px, 10.5px + 0.4375vw, 14px)"
  },
  lineHeight: {
    code: "1.6"
  },
  components: {
    JoyInput: {
      defaultProps: {
        slotProps: {
          input: {
            spellCheck: false
          }
        }
      }
    },
    JoyTypography: {
      styleOverrides: {
        root: {
          wordBreak: "normal",
          overflowWrap: "anywhere",
        }
      }
    }
  }
});

export default GlobalTheme;
