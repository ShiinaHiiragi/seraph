import React from "react";
import { styled } from "@mui/joy/styles";
import Breadcrumbs from "@mui/joy/Breadcrumbs";
import Link from "@mui/joy/Link";
import Typography from "@mui/joy/Typography";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import GlobalContext from "./constants";
import Caption from "../components/Caption";
import { Link as RouterLink } from "react-router-dom";

export const routePaddingX = { xs: "18px", sm: "24px" };

export const routeTitleStyle = {
  px: routePaddingX,
  pb: { xs: "8px", sm: "12px" }
};

export const routeListStyle = {
  flex: 1,
  minHeight: 0,
  mr: { xs: `-${routePaddingX.xs}`, sm: `-${routePaddingX.sm}` },
  mb: -2,
  pr: routePaddingX,
  pb: 2,
  overflowX: "hidden",
  overflowY: "auto"
};

export const mobileListStyle = {
  ...routeListStyle,
  display: { xs: "block", sm: "none" },
  pl: "4px",
  pr: `calc(${routePaddingX.xs} + 4px)`
};

const RouteFieldRaw = styled("div")(({ theme }) => ({
  width: "100%",
  height: "100%",
  display: "flex",
  flexGrow: 1
}));

const RouteField = (props) => {
  // Welcome, Error: display
  // File Explorer: display, path, link, title, sxRaw, sx
  // Utilities: display, path, title
  const {
    display,
    path,
    link,
    title,
    sxRaw,
    temp,
    children,
    sx,
    ...otherProps
  } = props;
  const context = React.useContext(GlobalContext);
  const breadcrumb = React.useMemo(() => path ?? [ ], [path]);

  // after second tick, the globalSwitch were set properly
  React.useEffect(() => {
    if (context.secondTick && !display) {
      const loginButton = document.querySelector("#loginButton");
      if (loginButton) {
        loginButton.click()
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context.secondTick, display]);

  return (
    <RouteFieldRaw
      className="RouteFieldRawOuter"
      sx={{
        position: "relative",
        flexDirection: "column",
        pt: { xs: "12px", sm: "16px" },
        ...sxRaw
      }}
    >
      {
        path &&
        <Breadcrumbs
          size="md"
          separator={<ChevronRightRoundedIcon fontSize="sm" />}
          sx={{ px: routePaddingX, py: { xs: "8px", sm: "12px" } }}
        >
          <Link
            component={RouterLink}
            to="/"
            underline="none"
            color="neutral"
          >
            <HomeRoundedIcon />
          </Link>
          {path.length > 0 && breadcrumb.slice(0, -1).map((item, index) => (
            <Link
              component={link !== undefined ? RouterLink : undefined}
              to={link?.split("/")?.slice(0, index + 2)?.join("/")}
              key={index}
              underline="none"
              fontWeight={500}
              fontSize={12}
              color={"neutral"}
              sx={{
                cursor: link ? "pointer" : "default",
                maxWidth: "20vw",
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis"
              }}
            >
              {item}
            </Link>
          ))}
          {path.length > 0 && (
            <Typography
              color={"primary"}
              fontWeight={500}
              fontSize={12}
              sx={{
                maxWidth: "30vw",
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis"
              }}
            >
              {breadcrumb.slice(-1)[0]}
            </Typography>
          )}
        </Breadcrumbs>
      }
      {
        title && typeof title === "string"
          ? <Typography
            level="h3"
            children={title}
            sx={routeTitleStyle}
          /> : title
      }
      <RouteFieldRaw
        className="RouteFieldRawInner"
        sx={{ px: routePaddingX, pb: 2, ...sx }}
        {...otherProps}
      >
        {display
          ? children
          : <Caption
            title={context.languagePicker("universal.placeholder.deny.title")}
            caption={
              temp
                ? context.languagePicker("universal.placeholder.deny.captionPass")
                : context.languagePicker("universal.placeholder.deny.captionAnonymous")
            }
          />}
      </RouteFieldRaw>
    </RouteFieldRaw>
  )
}

export default RouteField;
