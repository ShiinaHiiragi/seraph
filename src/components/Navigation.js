import React from "react";
import List from "@mui/joy/List";
import ListSubheader from "@mui/joy/ListSubheader";
import ListItem from "@mui/joy/ListItem";
import ListItemButton from "@mui/joy/ListItemButton";
import ListItemDecorator from "@mui/joy/ListItemDecorator";
import ListItemContent from "@mui/joy/ListItemContent";
import IconButton from "@mui/joy/IconButton";
import Typography from "@mui/joy/Typography"
import GreyLogo from "../logo-grey.svg";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import FolderSpecialOutlinedIcon from "@mui/icons-material/FolderSpecialOutlined";
import NavigateNextOutlinedIcon from "@mui/icons-material/NavigateNextOutlined";
import EventNoteOutlinedIcon from "@mui/icons-material/EventNoteOutlined";
// import ForwardToInboxOutlinedIcon from "@mui/icons-material/ForwardToInboxOutlined";
import TerminalOutlinedIcon from "@mui/icons-material/TerminalOutlined";
import CodeOutlinedIcon from "@mui/icons-material/CodeOutlined";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import DoneIcon from "@mui/icons-material/Done";
import GlobalContext, { defaultSetting, pathStartWith } from "../interface/constants";
import { useNavigate } from "react-router-dom";

export default function Navigation(props) {
  const { setDrawerOpen } = props;
  const context = React.useContext(GlobalContext);

  const showCrepe = context.isAuthority || context.setting.crepe.show;
  const showCode = context.isAuthority || (context.setting.code?.show ?? defaultSetting.code.show);
  const showCard = context.isAuthority || context.setting.hare.show;

  const navigate = useNavigate();
  const navigateTo = React.useCallback((pathname) => {
    navigate(pathname);
    setDrawerOpen(false);
  }, [navigate, setDrawerOpen]);

  return (
    <React.Fragment>
      {context.firstTick &&
        <List
          size="sm"
          sx={{
            "--ListItem-radius": "8px",
            "--List-gap": "4px",
          }}
        >
          <ListItem sx={{ paddingLeft: 0, display: { xs: "inline-flex", sm: "inline-flex", md: "none" } }}>
            <IconButton
              onClick={() => navigateTo("/")}
              sx={{
                paddingLeft: "0px",
                cursor: "pointer",
                "&:hover, &:active": { bgcolor: "transparent" }
              }}
            >
              <img src={GreyLogo} width={24} height={24} alt="" />
            </IconButton>
            <Typography component="h1" fontWeight="lg" sx={{ letterSpacing: "0.06em" }}>
              {context.languagePicker("nav.title")}
            </Typography>
          </ListItem>
          <ListItem nested>
            <ListSubheader>
              {context.languagePicker("nav.public")}
              <IconButton
                size="sm"
                variant="plain"
                color="primary"
                sx={{
                  ml: 'auto',
                  '--IconButton-size': '24px',
                  backgroundColor: (theme) => {
                    return /^\/public\/*$/.test(window.location.pathname)
                      ? theme.palette.primary.plainActiveBg
                      : "transparent"
                  }
                }}
                onClick={() => navigateTo("/public")}
                disabled={/^\/public\/*$/.test(window.location.pathname)}
              >
                <NavigateNextOutlinedIcon fontSize="small" color="primary" />
              </IconButton>
            </ListSubheader>
            <List
              sx={{
                "& .JoyListItemButton-root": { p: "8px" },
              }}
            >
              {context.sortedPublicFolders.map((item, index) => (
                <ListItem key={index}>
                  <ListItemButton
                    selected={pathStartWith(`/public/${item}`)}
                    onClick={() => navigateTo(`/public/${item}`)}
                  >
                    <ListItemDecorator>
                      <FolderOutlinedIcon fontSize="small" />
                    </ListItemDecorator>
                    <ListItemContent>{item}</ListItemContent>
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </ListItem>

          {context.isAuthority && <ListItem nested>
            <ListSubheader>
              {context.languagePicker("nav.private")}
              <IconButton
                size="sm"
                variant="plain"
                color="primary"
                sx={{
                  ml: 'auto',
                  '--IconButton-size': '24px',
                  backgroundColor: (theme) => {
                    return /^\/private\/*$/.test(window.location.pathname)
                      ? theme.palette.primary.plainActiveBg
                      : "transparent"
                  }
                }}
                onClick={() => navigateTo("/private")}
                disabled={/^\/private\/*$/.test(window.location.pathname)}
              >
                <NavigateNextOutlinedIcon fontSize="small" color="primary" />
              </IconButton>
            </ListSubheader>
            <List
              sx={{
                "& .JoyListItemButton-root": { p: "8px" },
              }}
            >
              {context.sortedPrivateFolders.map((item, index) => (
                <ListItem key={index}>
                  <ListItemButton
                    selected={pathStartWith(`/private/${item}`)}
                    onClick={() => navigateTo(`/private/${item}`)}
                  >
                    <ListItemDecorator>
                      {context.secret.includes(item)
                        ? <FolderSpecialOutlinedIcon fontSize="small" />
                        : <FolderOutlinedIcon fontSize="small" />}
                    </ListItemDecorator>
                    <ListItemContent>{item}</ListItemContent>
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </ListItem>}

          {(showCrepe || showCode || showCard) && (
            <ListItem nested>
              <ListSubheader>
                {context.languagePicker("nav.utility.title")}
              </ListSubheader>
              <List
                sx={{
                  "& .JoyListItemButton-root": { p: "8px" },
                }}
              >
                {showCrepe && <ListItem>
                  <ListItemButton
                    selected={pathStartWith("/crepe")}
                    onClick={() => {
                      if (!pathStartWith("/crepe")) {
                        navigateTo("/crepe");
                      }
                    }}
                  >
                    <ListItemDecorator sx={{ color: "neutral.500" }}>
                      <EventNoteOutlinedIcon fontSize="small" />
                    </ListItemDecorator>
                    <ListItemContent>{context.languagePicker("nav.utility.milkdown")}</ListItemContent>
                  </ListItemButton>
                </ListItem>}
                {/* {context.isAuthority && <ListItem>
                  <ListItemButton
                    selected={pathStartWith("/subscription")}
                    onClick={() => navigateTo("/subscription")}
                  >
                    <ListItemDecorator sx={{ color: "neutral.500" }}>
                      <ForwardToInboxOutlinedIcon fontSize="small" />
                    </ListItemDecorator>
                    <ListItemContent>{context.languagePicker("nav.utility.subscription")}</ListItemContent>
                  </ListItemButton>
                </ListItem>} */}
                {showCode && <ListItem>
                  <ListItemButton
                    selected={pathStartWith("/code")}
                    onClick={() => {
                      if (!pathStartWith("/code")) {
                        navigateTo("/code");
                      }
                    }}
                  >
                    <ListItemDecorator sx={{ color: "neutral.500" }}>
                      <CodeOutlinedIcon fontSize="small" />
                    </ListItemDecorator>
                    <ListItemContent>{context.languagePicker("nav.utility.code")}</ListItemContent>
                  </ListItemButton>
                </ListItem>}
                {showCard && <ListItem>
                  <ListItemButton
                    selected={pathStartWith("/card")}
                    onClick={() => {
                      if (!pathStartWith("/card")) {
                        navigateTo("/card");
                      }
                    }}
                  >
                    <ListItemDecorator sx={{ color: "neutral.500" }}>
                      <StyleOutlinedIcon fontSize="small" />
                    </ListItemDecorator>
                    <ListItemContent>{context.languagePicker("nav.utility.card")}</ListItemContent>
                  </ListItemButton>
                </ListItem>}
                {context.isAuthority && !context.isTempPass && <ListItem>
                  <ListItemButton
                    selected={pathStartWith("/terminal")}
                    onClick={() => navigateTo("/terminal")}
                  >
                    <ListItemDecorator sx={{ color: "neutral.500" }}>
                      <TerminalOutlinedIcon fontSize="small" />
                    </ListItemDecorator>
                    <ListItemContent>{context.languagePicker("nav.utility.terminal")}</ListItemContent>
                  </ListItemButton>
                </ListItem>}
                {context.isAuthority && <ListItem>
                  <ListItemButton
                    selected={pathStartWith("/todo")}
                    onClick={() => navigateTo("/todo")}
                  >
                    <ListItemDecorator sx={{ color: "neutral.500" }}>
                      <DoneIcon fontSize="small" />
                    </ListItemDecorator>
                    <ListItemContent>{context.languagePicker("nav.utility.todo")}</ListItemContent>
                  </ListItemButton>
                </ListItem>}
              </List>
            </ListItem>
          )}
        </List>}
    </React.Fragment>
  );
}
