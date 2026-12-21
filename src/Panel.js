import React from "react";
import CssBaseline from "@mui/joy/CssBaseline";
import GlobalStyles from "@mui/joy/GlobalStyles";
import { styled, CssVarsProvider } from "@mui/joy/styles";
import { createBrowserRouter, RouterProvider, Outlet } from "react-router-dom";
import { Toaster } from "sonner";

import Header from "./components/Header";
import Navigation from "./components/Navigation";
import FlexNavigation, {
  navigationDefaultWidth,
  navigationMinWidth,
  navigationMaxPercent
} from "./components/FlexNavigation";
import SideDrawer from "./components/SideDrawer";

import Init from "./modal/Init";
import Reconfirm from "./modal/Reconfirm";

import { loadLanguage, languagePickerSpawner } from "./interface/languagePicker";
import GlobalTheme from "./interface/theme";
import GlobalContext, {
  ConstantContext,
  globalState,
  defaultMetadata,
  defaultClipboard,
  defaultSetting,
  setValue,
  request,
  toast,
  toastTheme
} from "./interface/constants";

import Loading from "./main/Loading";
import RouterError from "./main/RouterError";
import ChunkError from "./main/ChunkError";

const Welcome = React.lazy(() => import("./main/Welcome"));
const FileExplorer = React.lazy(() => import("./main/FileExplorer"));
const Milkdown = React.lazy(() => import("./main/Milkdown"));
const Subscription = React.lazy(() => import("./main/Subscription"));
const Terminal = React.lazy(() => import("./main/Terminal"));
const Code = React.lazy(() => import("./main/Code"));
const Card = React.lazy(() => import("./main/Card"));
const TODO = React.lazy(() => import("./main/TODO"));

const RouterBridgeContext = React.createContext(null);

const scrollbarStyle = {
  "::-webkit-scrollbar": {
    width: "6px",
    height: "6px",
    borderRadius: 0
  },
  "::-webkit-scrollbar-button": {
    display: "none",
    width: 0,
    height: 0
  },
  "::-webkit-scrollbar-track, ::-webkit-scrollbar-corner": {
    borderRadius: 0,
    backgroundColor: "var(--joy-palette-background-body)"
  },
  "::-webkit-scrollbar-thumb": {
    borderRadius: 0,
    backgroundColor: "var(--joy-palette-scrollbarThumb)"
  },
  "@supports not selector(::-webkit-scrollbar)": {
    "*": {
      scrollbarWidth: "thin",
      scrollbarColor: "var(--joy-palette-scrollbarThumb) var(--joy-palette-background-body)"
    }
  }
};

const Root = styled('div')(({ theme }) => ({
  width: "100vw",
  height: "100dvh",
  display: "flex",
  flexDirection: "column",
  userSelect: "none",
  "& ::selection": {
    background: "var(--joy-palette-neutral-softActiveBg)"
  }
}));

const HeaderField = styled('div')(({ theme }) => ({
  width: "100%",
  minHeight: { xs: "65px", sm: "65px", md: "73px" }
}));

const ContentField = styled('div')(({ theme }) => ({
  width: "100%",
  flexGrow: 1,
  display: "flex",
  flexDirection: "row",
  overflowY: "hidden",
  overflowX: "hidden",
}));

const NavigationField = styled(FlexNavigation)(({ theme }) => ({
  width: navigationDefaultWidth,
  minWidth: navigationMinWidth,
  maxWidth: `${navigationMaxPercent}%`,
  flexShrink: 0,
  padding: theme.spacing(2),
  backgroundColor: theme.palette.background.surface,
  borderRight: "1px solid",
  borderColor: theme.palette.divider,
  [theme.breakpoints.down("md")]: {
    display: "none",
  },
  overflowY: "auto",
  overflowX: "auto",
}));

const MainField = styled('div')(({ theme }) => ({
  flexGrow: 1,
  overflowY: "hidden",
  overflowX: "hidden",
}));

const PublicExplorer = () => {
  const {
    clipboard,
    setClipboard,
    setPublicFolders,
    setPrivateFolders
  } = React.useContext(RouterBridgeContext);

  return (
    <FileExplorer
      type="public"
      clipboard={clipboard}
      setClipboard={setClipboard}
      setPublicFolders={setPublicFolders}
      setPrivateFolders={setPrivateFolders}
    />
  );
}

const PrivateExplorer = () => {
  const {
    clipboard,
    setClipboard,
    setPublicFolders,
    setPrivateFolders
  } = React.useContext(RouterBridgeContext);

  return (
    <FileExplorer
      type="private"
      clipboard={clipboard}
      setClipboard={setClipboard}
      setPublicFolders={setPublicFolders}
      setPrivateFolders={setPrivateFolders}
    />
  );
}

const PanelLayout = () => {
  const {
    setting
  } = React.useContext(GlobalContext);

  const {
    modalInitOpen,
    modalReconfirm,
    setModalReconfirm,
    setModalInitOpen,
    setGlobalSwitch,
    setClipboard,
    setMetadata,
    setSetting,
    setSettingPair,
    setPublicFolders,
    setPrivateFolders,
    setSecret,
    setFirstTick
  } = React.useContext(RouterBridgeContext);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  return (
    <React.Fragment>
      <GlobalStyles styles={toastTheme} />
      <GlobalStyles styles={scrollbarStyle} />
      <Root className="Root">
        <CssVarsProvider
          disableTransitionOnChange
          theme={GlobalTheme(setting.meta.language)}
        >
          <CssBaseline />
          <HeaderField className="HeaderField">
            <Header
              setGlobalSwitch={setGlobalSwitch}
              setDrawerOpen={setDrawerOpen}
              setPublicFolders={setPublicFolders}
              setPrivateFolders={setPrivateFolders}
              setSecret={setSecret}
              setMetadata={setMetadata}
              setClipboard={setClipboard}
              setSetting={setSetting}
              setSettingPair={setSettingPair}
            />
          </HeaderField>
          {drawerOpen && (
            <SideDrawer onClose={() => setDrawerOpen(false)}>
              <Navigation setDrawerOpen={setDrawerOpen} />
            </SideDrawer>
          )}
          <ContentField className="ContentField">
            <NavigationField className="NavigationField">
              <Navigation setDrawerOpen={setDrawerOpen} />
            </NavigationField>
            <MainField className="MainField">
              <React.Suspense fallback={<Loading />}>
                <Outlet />
              </React.Suspense>
            </MainField>
          </ContentField>
          <Init
            setFirstTick={setFirstTick}
            setGlobalSwitch={setGlobalSwitch}
            setClipboard={setClipboard}
            setSetting={setSetting}
            setMetadata={setMetadata}
            setPublicFolders={setPublicFolders}
            setPrivateFolders={setPrivateFolders}
            setSecret={setSecret}
            modalInitOpen={modalInitOpen}
            setModalInitOpen={setModalInitOpen}
          />
          <Reconfirm
            modalReconfirm={modalReconfirm}
            setModalReconfirm={setModalReconfirm}
          />
          <Toaster
            position="top-center"
            richColors
            closeButton
            style={{
              "--toast-close-button-start": "unset",
              "--toast-close-button-end": "0",
              "--toast-close-button-transform": "translate(35%, -35%)",
            }}
          />
        </CssVarsProvider>
      </Root>
    </React.Fragment>
  );
};

const Panel = () => {
  // data router
  // refactored from browser router
  const routerRef = React.useRef(null);
  if (!routerRef.current) {
    routerRef.current = createBrowserRouter([{
      path: "/",
      element: <PanelLayout />,
      children: [{
        errorElement: <ChunkError />,
        children: [
          { index: true, element: <Welcome /> },
          { path: "public/*", element: <PublicExplorer /> },
          { path: "private/*", element: <PrivateExplorer /> },
          { path: "crepe/*", element: <Milkdown /> },
          { path: "subscription", element: <Subscription /> },
          { path: "terminal", element: <Terminal /> },
          { path: "code/style/crepe", element: <Code styleType="crepe" /> },
          { path: "code/style/code", element: <Code styleType="code" /> },
          { path: "code/*", element: <Code /> },
          { path: "card/*", element: <Card /> },
          { path: "todo", element: <TODO /> },
          { path: "*", element: <RouterError /> },
        ],
      }],
    }]);
  }

  // independent components
  const [modalInitOpen, setModalInitOpen] = React.useState(false);
  const [modalReconfirm, setModalReconfirm] = React.useState({
    open: false,
    captionFirstHalf: "",
    handleAction: () => { }
  });

  // global states
  const [globalSwitch, setGlobalSwitch] = React.useState(globalState.INNOCENT);
  const [clipboard, setClipboard] = React.useState(defaultClipboard);
  const [metadata, setMetadata] = React.useState(defaultMetadata);
  const [setting, setSetting] = React.useState(defaultSetting);

  const globalModified = React.useRef(false);
  const setGlobalModified = React.useCallback((modified) => {
    globalModified.current = modified;
  }, []);

  React.useLayoutEffect(() => {
    const handleInvalidToken = () => setGlobalSwitch(globalState.ANONYMOUS);
    ConstantContext.onInvalidToken = handleInvalidToken;
    ConstantContext.globalModified = globalModified;
    return () => {
      ConstantContext.onInvalidToken = undefined;
      ConstantContext.globalModified = undefined;
    };
  }, []);
  const setSettingPair = React.useCallback((key, value) => {
    setSetting((setting) => setValue(setting, key, value))
  }, []);

  const [publicFolders, setPublicFolders] = React.useState([]);
  const [privateFolders, setPrivateFolders] = React.useState([]);
  const [secret, setSecret] = React.useState([]);
  const sortedPublicFolders = React.useMemo(() => publicFolders.sortBy(null, false, true), [publicFolders]);
  const sortedPrivateFolders = React.useMemo(() => privateFolders.sortBy(null, false, true), [privateFolders]);

  // global clocks, explicit life cycles, only set once
  // when set to true, the corresponding tick ends
  const [firstTick, setFirstTick] = React.useState(false);
  const [secondTick, setSecondTick] = React.useState(false);

  // language related
  const [loadedLanguage, setLoadedLanguage] = React.useState(
    defaultSetting.meta.language
  );

  React.useEffect(() => {
    let active = true;
    loadLanguage(setting.meta.language)
      .then(() => {
        if (active) {
          setLoadedLanguage(setting.meta.language);
        }
      });
    return () => {
      active = false;
    };
  }, [setting.meta.language]);

  const languagePicker = React.useMemo(() => {
    window.loadedLanguage = loadedLanguage;
    ConstantContext.languagePicker = languagePickerSpawner(loadedLanguage);
    document.title = ConstantContext.languagePicker("nav.title");
    document.documentElement.lang = loadedLanguage;
    return ConstantContext.languagePicker;
  }, [loadedLanguage]);

  // first tick starts on page loaded, ends after receiving metadata
  React.useEffect(() => {
    request("GET/auth/meta", undefined, undefined, undefined, setModalInitOpen)
      .then((data) => loadLanguage(data.setting.meta.language).then(() => data))
      .then((data) => {
        setSetting(data.setting);
        setPublicFolders(data.public);
        setFirstTick(true);

        if (data.private) {
          setPrivateFolders(data.private);
          setSecret(data.secret);
          setMetadata(data.metadata);
          setClipboard(data.clipboard);
          setGlobalSwitch(data.full ? globalState.AUTHORITY : globalState.PASS);
          if (data.saltWarning) {
            toast.error(
              languagePickerSpawner(data.setting.meta.language)("modal.toast.warning.saltMissing")
                .format(data.metadata.appdata),
              { duration: Infinity }
            );
          }
        } else {
          setGlobalSwitch(globalState.ANONYMOUS);
        }
      })
  }, []);

  // second tick starts after first tick is set, ends after globalSwitch is set
  React.useEffect(() => {
    if (firstTick && globalSwitch !== globalState.INNOCENT) {
      setSecondTick(true);
    }
  }, [firstTick, globalSwitch]);

  // hide some elements
  const isAuthority = React.useMemo(
    () => 
      globalSwitch === globalState.PASS
        || globalSwitch === globalState.AUTHORITY,
    [globalSwitch]
  );
  const isTempPass = React.useMemo(
    () => globalSwitch === globalState.PASS,
    [globalSwitch]
  );

  const [style, setStyle] = React.useState({
    crepe: null,
    code: null
  });

  // crepeEditor.current !== null when crepe is loaded
  // crepeSnapshot save current text every time setting is toggled
  // and act as init value for re-construction when setting changed
  const crepeEditor = React.useRef(null);
  const crepeUtils = React.useRef(null);
  const crepeSnapshot = React.useRef(null);
  const crepeSelect = React.useRef(null);
  const crepeScroll = React.useRef(null);

  const switchAction = React.useCallback((actionName) => (...args) => {
    if (crepeEditor.current?.status === "Created") {
      const handleAction = crepeUtils.current[actionName];
      const result = crepeEditor.current.action(handleAction(...args));
      return result === undefined ? true : result;
    } else {
      return false;
    }
  }, []);

  const crepeRef = React.useMemo(() => ({
    editor: crepeEditor,
    utils: crepeUtils,
    snapshot: crepeSnapshot,
    select: crepeSelect,
    scroll: crepeScroll,
    load: (editor, utils) => {
      crepeEditor.current = editor;
      crepeUtils.current = utils;
    },
    unload: () => {
      crepeEditor.current = null;
      crepeUtils.current = null;
    },
    isLoaded: () => crepeEditor.current !== null,
    isCreated: () => crepeEditor.current?.status === "Created",
    getText: switchAction("getMarkdown"),
    setText: switchAction("replaceAll"),
    getSelect: switchAction("actionCaret"),
    setSelect: switchAction("actionFocus"),
    getScroll: () => crepeUtils.current?.getScroll?.() ?? false,
    setScroll: (scrollRef, milkdownRef) =>
      crepeUtils.current?.setScroll?.(scrollRef, milkdownRef) ?? false,
    setReadOnly: (readOnly) => crepeUtils.current?.setReadOnly(readOnly)
  }), [switchAction]);

  return (
    <GlobalContext.Provider
      value={{
        isAuthority: isAuthority,
        isTempPass: isTempPass,
        firstTick: firstTick,
        secondTick: secondTick,
        crepeRef: crepeRef,
        setGlobalModified: setGlobalModified,
        style: style,
        setStyle: setStyle,
        metadata: metadata,
        setting: setting,
        modalReconfirm: modalReconfirm,
        sortedPublicFolders: sortedPublicFolders,
        sortedPrivateFolders: sortedPrivateFolders,
        secret: secret,
        setSecret: setSecret,
        languagePicker: languagePicker,
        setModalReconfirm: setModalReconfirm
      }}
    >
      <RouterBridgeContext.Provider
        value={{
          modalInitOpen: modalInitOpen,
          modalReconfirm: modalReconfirm,
          clipboard: clipboard,
          setModalReconfirm: setModalReconfirm,
          setModalInitOpen: setModalInitOpen,
          setGlobalSwitch: setGlobalSwitch,
          setClipboard: setClipboard,
          setMetadata: setMetadata,
          setSetting: setSetting,
          setSettingPair: setSettingPair,
          setPublicFolders: setPublicFolders,
          setPrivateFolders: setPrivateFolders,
          setSecret: setSecret,
          setFirstTick: setFirstTick
        }}
      >
        <RouterProvider router={routerRef.current} />
      </RouterBridgeContext.Provider>
    </GlobalContext.Provider>
  );
};

export default Panel;
