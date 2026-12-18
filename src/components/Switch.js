import React from "react";
import { useNavigate } from "react-router-dom";
import IconButton from "@mui/joy/IconButton";
import CodeOutlinedIcon from "@mui/icons-material/CodeOutlined";

const Switch = ({ to }) => {
  const navigateTo = useNavigate();

  return (
    <IconButton
      onClick={() => navigateTo(to)}
      size="sm"
      variant="plain"
      color="neutral"
      sx={{
        px: { xs: 1, md: 1.5 },
        height: "100%",
        minHeight: 0,
        flexShrink: 0,
        borderRadius: 0,
        color: "var(--joy-palette-neutral-600)",
        "&:hover": {
          backgroundColor: "var(--joy-palette-neutral-softHoverBg)"
        }
      }}
    >
      <CodeOutlinedIcon sx={{ fontSize: "1rem" }} />
    </IconButton>
  );
};

export default Switch;
