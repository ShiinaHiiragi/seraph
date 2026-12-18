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
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import EventNoteOutlinedIcon from "@mui/icons-material/EventNoteOutlined";
// import ForwardToInboxOutlinedIcon from "@mui/icons-material/ForwardToInboxOutlined";
import TerminalOutlinedIcon from "@mui/icons-material/TerminalOutlined";
import CodeOutlinedIcon from "@mui/icons-material/CodeOutlined";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import DoneIcon from "@mui/icons-material/Done";
import GlobalContext, { defaultSetting, pathEqual, pathStartWith } from "../interface/constants";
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

  const renderFolderGroup = (type, folders) => (
    <ListItem nested>
      <ListItemButton
        selected={pathEqual(`/${type}`)}
        onClick={() => navigateTo(`/${type}`)}
        sx={{
          p: 0,
          "&:hover svg, &.Mui-selected svg": { color: "primary.500" }
        }}
      >
        <ListSubheader sx={{ flex: 1, marginInline: 0 }}>
          {context.languagePicker(`nav.${type}`)}
          <ArrowForwardRoundedIcon sx={{ ml: "auto", fontSize: 18, color: "neutral.400" }} />
        </ListSubheader>
      </ListItemButton>
      <List>
        {folders.map((item) => (
          <ListItem key={item}>
            <ListItemButton
              selected={pathStartWith(`/${type}/${item}`)}
              onClick={() => navigateTo(`/${type}/${item}`)}
            >
              <ListItemDecorator>
                {type === "private" && context.secret.includes(item)
                  ? <FolderSpecialOutlinedIcon fontSize="small" />
                  : <FolderOutlinedIcon fontSize="small" />}
              </ListItemDecorator>
              <ListItemContent>{item}</ListItemContent>
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </ListItem>
  );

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
          {renderFolderGroup("public", context.sortedPublicFolders)}
          {context.isAuthority && renderFolderGroup("private", context.sortedPrivateFolders)}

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
