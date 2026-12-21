import React from "react";
import { useParams } from "react-router";
import Fuse from "fuse.js";
import isValidFilename from "valid-filename";
import Box from "@mui/joy/Box";
import FormControl from "@mui/joy/FormControl";
import FormLabel from "@mui/joy/FormLabel";
import Select from "@mui/joy/Select";
import Option from "@mui/joy/Option";
import MenuButton from '@mui/joy/MenuButton';
import Dropdown from '@mui/joy/Dropdown';
import Menu from '@mui/joy/Menu';
import MenuItem from '@mui/joy/MenuItem';
import ListDivider from '@mui/joy/ListDivider';
import SearchIcon from "@mui/icons-material/Search";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import FileUploadOutlinedIcon from "@mui/icons-material/FileUploadOutlined";
import GlobalContext, {
  Status,
  toast,
  request,
  requestPage,
  reactionInterval,
  toastDuration,
  encodePath,
  pathEqual,
  pathStartWith
} from "../interface/constants";
import { PageState } from "./Loading";
import RouteField from "../interface/RouteField";
import SemiInput from "../interface/SemiInput";
import FileTable from "../components/FileTable";
import FileList from "../components/FileList";
import ModalForm from "../modal/Form";

const FileExplorer = (props) => {
  const {
    type,
    clipboard,
    setClipboard,
    setPublicFolders,
    setPrivateFolders
  } = props;
  const { "*": rawFolderName } = useParams();
  const context = React.useContext(GlobalContext);
  const folderName = React.useMemo(
    () => rawFolderName
      .replace(/\/+/g, "/")
      .replace(/^\//, '')
      .replace(/\/$/, ''),
    [rawFolderName]
  );

  const [filesList, setFilesList] = React.useState([]);
  const [filesSorting, setFilesSorting] = React.useState([
    context.setting.file.sort.field,
    context.setting.file.sort.reverse
  ]);
  const [folderState, setFolderState] = React.useState(0);
  const [selected, setSelected] = React.useState(() => new Set());
  const [actionPending, setActionPending] = React.useState(false);

  // remove duplicate file entries
  const sortedFilesList = React.useMemo(() => 
    Object
      .values(Object.fromEntries(filesList.map((item) => [item.name, item])))
      .sortBy(...filesSorting, filesSorting[0] === "name"),
    [filesList, filesSorting]
  );

  const display = React.useMemo(() => {
    return type !== "private" || context.isAuthority;
  }, [type, context.isAuthority]);

  const handleClickSort = React.useCallback((target) => {
    setFilesSorting((filesSorting) => {
      return filesSorting[0] === target
        ? [filesSorting[0], !filesSorting[1]]
        : [target, false];
    });
  }, []);

  // after second tick, the globalSwitch were set properly
  React.useEffect(() => {
    setFolderState(0);
    setSelected(new Set());
    if (context.secondTick && display) {
      return requestPage(
        `GET/folder/${type}/${folderName}`,
        undefined,
        setFolderState,
        ({ info }) => setFilesList(info),
        { [Status.execErrCode.ResourcesUnexist]: -1 }
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    // check if
    // load with auth naturally
    context.secondTick,
    // login in same page
    context.isAuthority,
    // other folder are clicked
    type, folderName
  ]);

  // search and filter
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState(null);
  const [guard, setGuard] = React.useState(["", null]);
  const [filterList, setFilterList] = React.useState([]);

  const searcher = React.useMemo(() => new Fuse(
    sortedFilesList,
    { keys: ["name"] }
  ), [sortedFilesList])

  React.useEffect(() => {
    const newFilterList = [
      ...new Set(
        filesList
          .filter((item) => item.type !== "directory")
          .map((item) => item.type.split("/")[0].upperCaseFirst())
      )
    ].sortBy();

    if (filesList.some((item) => item.type === "directory")) {
      newFilterList.unshift("Directory")
    }
    setFilterList(newFilterList);
  }, [context, filesList]);

  React.useEffect(() => {
    setSearch("");
    setFilter(null);
  }, [type, folderName]);

  React.useEffect(() => setGuard((guard) => [search, guard[1]]), [search]);
  React.useEffect(() => setGuard((guard) => [guard[0], filter]), [filter]);

  const visibleFiles = React.useMemo(() => {
    const items = guard[0] === ""
      ? sortedFilesList
      : searcher.search(guard[0]).map((item) => item.item);
    if (guard[1] === null || guard[1] === "All") {
      return items;
    }
    const filter = guard[1].toLowerCase();
    return items.filter((item) => item.type === filter || item.type.startsWith(`${filter}/`));
  }, [guard, sortedFilesList, searcher]);

  const cutFiles = React.useMemo(() => {
    if (
      !context.isAuthority
        || clipboard.permanent !== false
        || clipboard.type !== type
        || clipboard.folderName !== folderName
    ) {
      return new Set();
    }
    return new Set(clipboard.items.map((item) => item.name));
  }, [context.isAuthority, clipboard, type, folderName]);

  React.useLayoutEffect(() => {
    setSelected((current) => {
      if (!current.size) {
        return current;
      }
      const next = new Set(visibleFiles
        .filter((item) => current.has(item.name))
        .map((item) => item.name)
      );
      return next.size === current.size ? current : next;
    });
  }, [visibleFiles]);

  React.useEffect(() => {
    const desktop = window.matchMedia("(min-width: 600px)");
    const handleChange = () => {
      if (!desktop.matches) {
        setSelected(new Set());
      }
    };
    desktop.addEventListener("change", handleChange);
    return () => desktop.removeEventListener("change", handleChange);
  }, []);

  // used by modal popup
  const [modalFilename, setModalFilename] = React.useState(null);
  const [modalFileLink, setModalFileLink] = React.useState(null);

  // used by submit
  const newFolderNameRef = React.useRef(null);
  const newMarkdownRef = React.useRef(null);
  const newTextRef = React.useRef(null);
  const newHareRef = React.useRef(null);
  const newLinkNameRef = React.useRef(null);
  const newLinkURLRef = React.useRef(null);
  const privateKeyRef = React.useRef(null);
  const newFilenameRef = React.useRef(null);
  const relinkRef = React.useRef(null);

  // used by onKeyDown
  const buttonNewFolderRef = React.useRef(null);
  const buttonNewMarkdownRef = React.useRef(null);
  const buttonNewTextRef = React.useRef(null);
  const buttonNewHareRef = React.useRef(null);
  const buttonNewLinkRef = React.useRef(null);
  const buttonDecryptRef = React.useRef(null);
  const buttonRenameRef = React.useRef(null);
  const buttonRelinkRef = React.useRef(null);

  // new folder
  const [modalNewFolderOpen, setModalNewFolderOpen] = React.useState(false);
  const [modalNewFolderLoading, setModalNewFolderLoading] = React.useState(false);
  const [formNewFolderNameText, setFormNewFolderNameText] = React.useState("");
  const handleCloseNewFolder = React.useCallback(() => {
    setModalNewFolderOpen(false);
    setModalNewFolderLoading(false);
    setFormNewFolderNameText("");
  }, [ ]);

  const modalNewFolderDisabled = React.useMemo(
    () => filesList.some((item) => item.name === formNewFolderNameText)
      || formNewFolderNameText.length === 0,
    [filesList, formNewFolderNameText]
  );

  const handleNewFolder = React.useCallback(() => {
    if (!isValidFilename(newFolderNameRef.current.value)) {
      toast.error(context.languagePicker("modal.toast.warning.illegalRename"));
      return;
    }

    const newFolderName = newFolderNameRef.current.value;
    setModalNewFolderLoading(true);
    toast.promise(new Promise((resolve, reject) => {
      request(
        "POST/file/new",
        {
          type: type,
          folderName: folderName,
          filename: newFolderName
        },
        { "": () => setModalNewFolderLoading(false) },
        reject
      )
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathStartWith(`/${type}/${folderName}`)) {
            setFilesList((filesList) => [
              ...filesList,
              newInfo
            ]);
          }

          if (folderName.length === 0) {
            (type === "private" ? setPrivateFolders : setPublicFolders)(
              (folders) => [
                ...folders,
                newFolderName
              ]
            )
          };
          handleCloseNewFolder();
          resolve();
        })
        .finally(() => setModalNewFolderLoading(false));
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.new")
        .format(newFolderName),
      error: (data) => data
    })
  }, [
    type,
    context,
    folderName,
    setPublicFolders,
    setPrivateFolders,
    handleCloseNewFolder
  ]);

  // new link
  const [modalNewLinkOpen, setModalNewLinkOpen] = React.useState(false);
  const [modalNewLinkLoading, setModalNewLinkLoading] = React.useState(false);
  const [formNewLinkNameText, setFormNewLinkNameText] = React.useState("");
  const [formNewLinkURLText, setFormNewLinkURLText] = React.useState("");
  const handleCloseNewLink = React.useCallback(() => {
    setModalNewLinkOpen(false);
    setModalNewLinkLoading(false);
    setFormNewLinkNameText("");
    setFormNewLinkURLText("");
  }, [ ]);

  const modalNewLinkDisabled = React.useMemo(
    () => filesList.some((item) => item.name === formNewLinkNameText)
      || formNewLinkNameText.length === 0
      || formNewLinkURLText.length === 0,
    [filesList, formNewLinkNameText, formNewLinkURLText]
  );

  const handleNewLink = React.useCallback(() => {
    if (!isValidFilename(newLinkNameRef.current.value)) {
      toast.error(context.languagePicker("modal.toast.warning.illegalRename"));
      return;
    }

    setModalNewLinkLoading(true);
    toast.promise(new Promise((resolve, reject) => {
      request(
        "POST/file/link",
        {
          type: type,
          folderName: folderName,
          filename: newLinkNameRef.current.value,
          url: newLinkURLRef.current.value
        },
        { "": () => setModalNewLinkLoading(false) },
        reject
      )
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathStartWith(`/${type}/${folderName}`)) {
            setFilesList((filesList) => [
              ...filesList,
              newInfo
            ]);
          }
          handleCloseNewLink();
          resolve(newInfo.name);
        })
        .finally(() => setModalNewLinkLoading(false));
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: (name) => context.languagePicker("modal.toast.success.new").format(name),
      error: (data) => data
    })
  }, [
    type,
    context,
    folderName,
    handleCloseNewLink
  ]);

  // new markdown
  const [modalNewMarkdownOpen, setModalNewMarkdownOpen] = React.useState(false);
  const [modalNewMarkdownLoading, setModalNewMarkdownLoading] = React.useState(false);
  const [formNewMarkdownText, setFormNewMarkdownText] = React.useState("");
  const handleCloseNewMarkdown = React.useCallback(() => {
    setModalNewMarkdownOpen(false);
    setModalNewMarkdownLoading(false);
    setFormNewMarkdownText("");
  }, [ ]);

  const modalNewMarkdownDisabled = React.useMemo(
    () => filesList.some((item) => item.name === formNewMarkdownText + ".md"),
    [filesList, formNewMarkdownText]
  );

  const handleNewMarkdown = React.useCallback(() => {
    if (!isValidFilename(newMarkdownRef.current.value)) {
      toast.error(context.languagePicker("modal.toast.warning.illegalRename"));
      return;
    }

    const newMarkdownName = newMarkdownRef.current.value;
    setModalNewMarkdownLoading(true);
    toast.promise(new Promise((resolve, reject) => {
      request(
        "POST/file/upload",
        {
          type: type,
          folderName: folderName,
          filename: newMarkdownName + ".md",
          base: ""
        },
        { "": () => setModalNewMarkdownLoading(false) },
        reject
      )
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathStartWith(`/${type}/${folderName}`)) {
            setFilesList((filesList) => [
              ...filesList,
              newInfo
            ]);
          }
          handleCloseNewMarkdown();
          resolve();
        })
        .finally(() => setModalNewMarkdownLoading(false));
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.new")
        .format(newMarkdownName),
      error: (data) => data
    })
  }, [
    type,
    context,
    folderName,
    handleCloseNewMarkdown
  ]);

  const [modalNewTextOpen, setModalNewTextOpen] = React.useState(false);
  const [modalNewTextLoading, setModalNewTextLoading] = React.useState(false);
  const [formNewTextName, setFormNewTextName] = React.useState("");
  const handleCloseNewText = React.useCallback(() => {
    setModalNewTextOpen(false);
    setModalNewTextLoading(false);
    setFormNewTextName("");
  }, [ ]);

  const modalNewTextDisabled = React.useMemo(
    () => formNewTextName.trim().length === 0
      || filesList.some((item) => item.name === formNewTextName),
    [filesList, formNewTextName]
  );

  const handleNewText = React.useCallback(() => {
    const newTextName = newTextRef.current.value;
    if (!newTextName.trim() || !isValidFilename(newTextName)) {
      toast.error(context.languagePicker("modal.toast.warning.illegalRename"));
      return;
    }

    setModalNewTextLoading(true);
    toast.promise(new Promise((resolve, reject) => {
      request(
        "POST/file/upload",
        {
          type: type,
          folderName: folderName,
          filename: newTextName,
          base: ""
        },
        { "": () => setModalNewTextLoading(false) },
        reject
      )
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathStartWith(`/${type}/${folderName}`)) {
            setFilesList((filesList) => [
              ...filesList,
              newInfo
            ]);
          }
          handleCloseNewText();
          resolve();
        })
        .finally(() => setModalNewTextLoading(false));
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.new")
        .format(newTextName),
      error: (data) => data
    })
  }, [
    context,
    type,
    folderName,
    handleCloseNewText
  ]);

  // new HARE
  const [modalNewHareOpen, setModalNewHareOpen] = React.useState(false);
  const [modalNewHareLoading, setModalNewHareLoading] = React.useState(false);
  const [formNewHareText, setFormNewHareText] = React.useState("");
  const handleCloseNewHare = React.useCallback(() => {
    setModalNewHareOpen(false);
    setModalNewHareLoading(false);
    setFormNewHareText("");
  }, [ ]);

  const modalNewHareDisabled = React.useMemo(
    () => formNewHareText.trim().length === 0
      || filesList.some((item) => item.name === formNewHareText + ".hare"),
    [filesList, formNewHareText]
  );

  const handleNewHare = React.useCallback(() => {
    if (!isValidFilename(newHareRef.current.value)) {
      toast.error(context.languagePicker("modal.toast.warning.illegalRename"));
      return;
    }

    const newHareName = newHareRef.current.value + ".hare";
    setModalNewHareLoading(true);
    toast.promise(new Promise((resolve, reject) => {
      request(
        "POST/file/upload",
        {
          type: type,
          folderName: folderName,
          filename: newHareName,
          base: btoa("[]")
        },
        { "": () => setModalNewHareLoading(false) },
        reject
      )
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathStartWith(`/${type}/${folderName}`)) {
            setFilesList((filesList) => [
              ...filesList,
              newInfo
            ]);
          }
          handleCloseNewHare();
          resolve();
        })
        .finally(() => setModalNewHareLoading(false));
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.new")
        .format(newHareName),
      error: (data) => data
    })
  }, [
    context,
    type,
    folderName,
    handleCloseNewHare
  ]);

  // uploading
  const uploadRef = React.useRef();
  const [dragging, setDragging] = React.useState(false);

  const handleUploadFiles = React.useCallback((files) => {
    let completedSize = 0;
    const total = files.length;
    const totalSize = files.reduce((sum, file) => sum + file.size, 0);
    if (total === 0) {
      return;
    }

    const renderProgress = (completed, uploadedSize) => (
      <Box sx={{
        textAlign: "right",
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
        fontSize: "0.75rem",
        opacity: 0.75
      }}>
        {context.setting.file.uploadSize
          ? `${uploadedSize.sizeFormat(2)} / ${totalSize.sizeFormat(2)}`
          : `${completed} / ${total}`}
      </Box>
    );

    const toastId = toast.loading(
      context.languagePicker("modal.toast.plain.uploading"),
      {
        duration: Infinity,
        className: "sonner-toast-upload",
        description: renderProgress(0, 0)
      }
    );
    const updateProgress = (completed, uploadedSize) => {
      toast.loading(
        context.languagePicker("modal.toast.plain.uploading"),
        {
          id: toastId,
          className: "sonner-toast-upload",
          description: renderProgress(completed, uploadedSize)
        }
      );
    };

    files.reduce((chain, { filename, filebase, size }, index) =>
      chain.then(() => {
        if (index > 0) {
          updateProgress(index, completedSize);
        }

        return new Promise((resolve, reject) => {
          let settled = false;
          request(
            "POST/file/upload",
            {
              type: type,
              folderName: folderName,
              filename: filename,
              base: filebase.split(",")[1]
            },
            undefined,
            (error) => {
              settled = true;
              reject(error);
            },
            undefined,
            ({ loaded, total: requestSize }) => {
              if (
                !settled
                  && requestSize
                  && context.setting.file.uploadSize
              ) {
                // The request contains Base64 JSON
                // map its ratio to file bytes.
                const progress = Math.min(1, Math.max(0, loaded / requestSize));
                updateProgress(index, completedSize + size * progress);
              }
            }
          ).then((data) => {
            settled = true;
            completedSize += size;
            const { statusCode, errorCode, ...newInfo } = data;
            if (pathStartWith(`/${type}/${folderName}`)) {
              setFilesList((filesList) => [
                ...filesList,
                newInfo
              ]);
            }
            resolve();
          });
        });
      }),
      Promise.resolve()
    )
      .then(() => {
        toast.success(
          context.languagePicker("modal.toast.success.upload")
            .format(
              total > 1
                ? context.languagePicker("modal.toast.success.files")
                : files[0].filename,
              folderName
            ),
          { id: toastId, className: "", description: null }
        );
        setTimeout(() => toast.dismiss(toastId), toastDuration)
      })
      .catch((error) => {
        toast.error(error, { id: toastId, className: "", description: null });
        setTimeout(() => toast.dismiss(toastId), toastDuration)
      });
  }, [type, folderName, context]);

  const handleProprocessFile = React.useCallback((files) => {
    Promise.all([...files].map((targetFile) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      if (!isValidFilename(targetFile.name)) {
        return reject(() =>
          toast.error(context.languagePicker("modal.toast.warning.illegalRename"))
        );
      }

      if (filesList.some((item) => item.name === targetFile.name)) {
        return reject(() =>
          toast.error(
            context.languagePicker("modal.toast.exception.identifierConflict")
              .format(targetFile.name)
          )
        );
      }

      reader.readAsDataURL(targetFile);
      reader.onload = (event) => {
        resolve({
          filename: targetFile.name,
          size: targetFile.size,
          filebase: event.target.result
        });
      };
      reader.onerror = (event) => {
        reject(() => {
          const error = event.target.error;
          toast.error(
            context.languagePicker("modal.toast.error.browserError")
              .format(error.name, error.message)
          );
        })
      }
    })))
      .then(handleUploadFiles)
      .catch((handleReport) => handleReport())
  }, [context, filesList, handleUploadFiles]);

  const handleDragOver = React.useCallback((event) => {
    event.preventDefault();
    if (!context.isAuthority || folderName.length === 0) {
      return;
    }
    setDragging(true);
  }, [context.isAuthority, folderName]);

  const handleDragLeave = React.useCallback((event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setDragging(false);
    }
  }, []);

  const handleDrop = React.useCallback((event) => {
    event.preventDefault();
    setDragging(false);
    if (!context.isAuthority || folderName.length === 0) {
      return;
    }
    if ([...event.dataTransfer.items].some((item) =>
        item.webkitGetAsEntry?.()?.isDirectory
    )) {
      toast.error(context.languagePicker("modal.toast.warning.uploadFolder"));
      return;
    }
    if (event.dataTransfer.files.length > 0) {
      handleProprocessFile(event.dataTransfer.files);
    }
  }, [context, folderName, handleProprocessFile]);

  // secret folders
  const handleSecret = React.useCallback(() => {
    const secret = !context.secret.includes(folderName);
    toast.promise(new Promise((resolve, reject) => {
      request("POST/file/secret", {
        folderName: folderName,
        secret: secret
      }, undefined, reject)
        .then((data) => {
          context.setSecret((secret) => {
            const folders = secret.filter((item) => item !== folderName);
            return data.secret ? [...folders, folderName] : folders;
          });
          resolve();
        });
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: secret
        ? context.languagePicker("modal.toast.success.markSecret")
          .format(folderName)
        : context.languagePicker("modal.toast.success.removeSecret")
          .format(folderName),
      error: (data) => data
    });
  }, [context, folderName]);

  const applyFileResult = React.useCallback((action, data) => {
    if (data?.clipboard) {
      setClipboard(data.clipboard);
    }
    const currentFolder = pathEqual(encodePath(`/${type}/${folderName}`));
    if (action === "copy" || action === "cut") {
      if (currentFolder && data?.clipboard) {
        setSelected(new Set());
      }
      return;
    }
    if (!data?.items?.length) {
      return;
    }

    const names = new Set(data.items.map((item) => item.name));
    const removeItems = (folders) => folders.filter((item) => !names.has(item));
    const removeFolders = (originType) => {
      if (originType === "private") {
        setPrivateFolders(removeItems);
        context.setSecret(removeItems);
      } else {
        setPublicFolders(removeItems);
      }
    };

    if (action === "delete") {
      if (currentFolder) {
        setFilesList((files) => files.filter((item) => !names.has(item.name)));
      }
      if (!folderName) {
        removeFolders(type);
      }
      return;
    }

    if (!clipboard.permanent && !clipboard.folderName) {
      removeFolders(clipboard.type);
    }
    if (!folderName) {
      (type === "private" ? setPrivateFolders : setPublicFolders)(
        (folders) => [...removeItems(folders), ...names]
      );
      if (type === "private") {
        const secret = data.items.filter((item) => item.secret).map((item) => item.name);
        context.setSecret((folders) => [...removeItems(folders), ...secret]);
      }
    }

    if (currentFolder) {
      const prefix = folderName ? `${folderName}/` : "";
      const source = clipboard.folderName.slice(prefix.length);
      const updateSize = !clipboard.permanent
        && clipboard.type === type
        && clipboard.folderName.startsWith(prefix)
        && source.length > 0
        && !source.includes("/");
      setFilesList((files) => [
        ...files.map((item) => updateSize && item.name === source
          ? { ...item, size: item.size - names.size }
          : item
        ),
        ...data.items.map(({ secret, ...item }) => item)
      ]);
    }
  }, [
    clipboard,
    context,
    type,
    folderName,
    setClipboard,
    setPublicFolders,
    setPrivateFolders
  ]);

  const handleFileAction = React.useCallback((action, filenames) => {
    const names = action === "paste"
      ? clipboard.items.map((item) => item.name)
      : filenames;
    if (actionPending || !names.length) {
      return;
    }

    const multiple = names.length > 1;
    const target = multiple ? names.length : names[0];
    const handleAction = () => {
      setActionPending(true);
      toast.promise(new Promise((resolve, reject) => {
        request(
          `POST/file/${action}`,
          action === "paste" ? { type, folderName, clipboard } : { type, folderName, filenames },
          { "": (data) => applyFileResult(action, data) },
          reject
        ).then((data) => {
          applyFileResult(action, data);
          resolve();
        });
      }).finally(() => setActionPending(false)), {
        loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
        success: context
          .languagePicker(`modal.toast.success.${action}${multiple ? "s" : ""}`)
          .format(target, folderName || `/${type}`),
        error: (data) => data
      });
    };

    if (action === "delete") {
      context.setModalReconfirm({
        open: true,
        captionFirstHalf: context
          .languagePicker(`modal.reconfirm.captionFirstHalf.${multiple ? "deleteFiles" : "deleteFile"}`)
          .format(target),
        handleAction
      });
    } else {
      handleAction();
    }
  }, [
    actionPending,
    applyFileResult,
    clipboard,
    context,
    type,
    folderName
  ]);

  // states and function for rename
  const [modalRenameOpen, setModalRenameOpen] = React.useState(false);
  const [modalRenameLoading, setModalRenameLoading] = React.useState(false);
  const [formNewFilenameText, setFormNewFilenameText] = React.useState("");
  const handleCloseRename = React.useCallback(() => {
    setModalFilename(null);
    setModalRenameOpen(false);
    setModalRenameLoading(false);
  }, [ ]);

  const modalRenameDisabled = React.useMemo(
    () => filesList.some((item) => item.name === formNewFilenameText)
      || formNewFilenameText.length === 0,
    [filesList, formNewFilenameText]
  );

  const handleRename = React.useCallback(() => {
    if (!isValidFilename(newFilenameRef.current.value)) {
      toast.error(context.languagePicker("modal.toast.warning.illegalRename"));
      return;
    }

    const originFilename = modalFilename, newFilename = newFilenameRef.current.value;
    setModalRenameLoading(true);
    toast.promise(new Promise((resolve, reject) => {
      request(
        "POST/file/rename",
        {
          type: type,
          folderName: folderName,
          filename: originFilename,
          newFilename: newFilename
        },
        { "": () => setModalRenameLoading(false) },
        reject
      )
        .then((data) => {
          const { statusCode, errorCode, clipboard, secret, ...newInfo } = data;
          if (type === "private" && folderName.length === 0) {
            context.setSecret((folders) => {
              const updated = folders.filter(
                (item) =>
                  item !== originFilename && item !== newFilename
              );
              return secret ? [...updated, newFilename] : updated;
            });
          }
          setClipboard(clipboard);

          if (pathStartWith(`/${type}/${folderName}`)) {
            setFilesList((filesList) => filesList.map((item) =>
              item.name === originFilename
                ? newInfo
                : item
            ));
          }
          if (folderName.length === 0) {
            (type === "private" ? setPrivateFolders : setPublicFolders)(
              (folders) => folders.map((item) =>
                item === originFilename ? newFilename : item
              )
            )
          }
          handleCloseRename();
          resolve();
        })
        .finally(() => setModalRenameLoading(false));
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.rename")
        .format(originFilename, newFilename),
      error: (data) => data
    })
  }, [
    context,
    type,
    folderName,
    modalFilename,
    setPublicFolders,
    setPrivateFolders,
    setClipboard,
    handleCloseRename
  ]);

  // states and function for modifying link
  const [modalRelinkOpen, setModalRelinkOpen] = React.useState(false);
  const [modalRelinkLoading, setModalRelinkLoading] = React.useState(false);
  const [formRelinkText, setFormRelinkText] = React.useState("");
  const handleCloseRelink = React.useCallback(() => {
    setModalFilename(null);
    setModalRelinkOpen(false);
    setModalRelinkLoading(false);
  }, [ ]);

  const modalRelinkDisabled = React.useMemo(
    () => formRelinkText === modalFileLink || formRelinkText.length === 0,
    [formRelinkText, modalFileLink]
  );

  const handleRelink = React.useCallback(() => {
    const filename = modalFilename;
    setModalRelinkLoading(true);
    toast.promise(new Promise((resolve, reject) => {
      request(
        "POST/file/relink",
        {
          type: type,
          folderName: folderName,
          filename: filename,
          url: relinkRef.current.value
        },
        { "": () => setModalRelinkLoading(false) },
        reject
      )
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathStartWith(`/${type}/${folderName}`)) {
            setFilesList((filesList) => filesList.map((item) =>
              item.name === filename
                ? newInfo
                : item
            ));
          }
          handleCloseRelink();
          resolve();
        })
        .finally(() => setModalRelinkLoading(false));
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context.languagePicker("modal.toast.success.relink"),
      error: (data) => data
    })
  }, [
    context,
    type,
    folderName,
    modalFilename,
    handleCloseRelink
  ]);

  // states and function for decrypt
  const [modalDecryptOpen, setModalDecryptOpen] = React.useState(false);
  const [modalDecryptLoading, setModalDecryptLoading] = React.useState(false);
  const [formPrivateKeyText, setFormPrivateKeyText] = React.useState("");
  const [formPrivateKeyError, setFormPrivateKeyError] = React.useState(false);
  const handleCloseDecrypt = React.useCallback(() => {
    setModalFilename(null);
    setModalDecryptOpen(false);
    setModalDecryptLoading(false);
    setFormPrivateKeyText("");
    setFormPrivateKeyError(false);
  }, [ ]);

  const handleDecrypt = React.useCallback(() => {
    setModalDecryptLoading(true);
    toast.promise(new Promise((resolve, reject) => {
      request(
        "POST/file/decrypt",
        {
          type: type,
          folderName: folderName,
          filename: modalFilename,
          privateKey: privateKeyRef.current.value
        },
        {
          "": () => setModalDecryptLoading(false),
          [Status.execErrCode.InvalidDecrypt]: () => setFormPrivateKeyError(true)
        },
        reject
      )
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathStartWith(`/${type}/${folderName}`)) {
            setFilesList((filesList) => [
              ...filesList,
              newInfo
            ]);
          }
          handleCloseDecrypt();
          resolve();
        })
        .finally(() => setModalDecryptLoading(false));
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.decrypt")
        .format(modalFilename),
      error: (data) => data
    })
  }, [
    context,
    type,
    folderName,
    modalFilename,
    handleCloseDecrypt
  ]);

  return (
    <RouteField
      display={display}
      path={[
        context.languagePicker(`nav.${type}`),
        ...(folderName.length ? folderName.split("/") : [])
      ]}
      link={`/${type}${folderName.length ? "/" : ""}${folderName}`}
      title={
        folderName.split("/").slice(-1)[0]
          || context.languagePicker(`nav.${type}`)
      }
      sxRaw={{ overflowY: "hidden" }}
      sx={{
        flexDirection: "column",
        minHeight: 0,
        overflow: "hidden"
      }}
    >
      <PageState state={folderState} />
      {folderState === 1 &&
        <Box
          sx={{
            flex: 1,
            position: "relative",
            display: "flex",
            flexDirection: "column",
            minHeight: 0
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <Box
            className="SearchAndFilters"
            sx={{
              borderRadius: "sm",
              pb: { xs: 1.5, sm: 2 },
              display: "flex",
              flexShrink: 0,
              flexWrap: "no-wrap",
              flexDirection: { xs: "column", sm: "row" },
              gap: { xs: 1.5, sm: 1.5 },
              "& > *": { minWidth: { xs: "120px", md: "160px" } },
            }}
          >
            <Box sx={{ display: "flex", flexGrow: 1 }}>
              <FormControl sx={{ width: "100%" }} size="sm">
                <SemiInput
                  initValue={search}
                  setValue={setSearch}
                  offset={reactionInterval.slow}
                  autoComplete="off"
                  placeholder={context.languagePicker("main.folder.viewRegulate.search")}
                  size="sm"
                  startDecorator={<SearchIcon />}
                />
              </FormControl>
            </Box>
            <Box
              sx={{
                display: "flex",
                gap: context.isAuthority ? 1.5 : 0,
                width: { xs: "100%", sm: "auto" }
              }}
            >
              <FormControl
                size="sm"
                sx={{
                  flexGrow: 1,
                  minWidth: context.isAuthority ? "160px" : "200px"
                }}
              >
                <Select
                  size="sm"
                  placeholder={context.languagePicker("main.folder.viewRegulate.filter")}
                  slotProps={{ button: { sx: { whiteSpace: "wrap" } } }}
                  value={filter}
                  onChange={(event) => setFilter(event.target.id)}
                >
                  <Option id="All" value="All">
                    {context.languagePicker("main.folder.viewRegulate.all")}
                  </Option>
                  {filterList.map((item) => (<Option id={item} key={item} value={item}>
                    {item === "Unknown"
                      ? context.languagePicker("main.folder.viewRegulate.unknown")
                      : item === "Directory"
                      ? context.languagePicker("main.folder.viewRegulate.directory")
                      : item}
                  </Option>))}
                </Select>
              </FormControl>
              {context.isAuthority &&
                <FormControl size="sm" sx={{ justifyContent: "flex-end" }}>
                  <Dropdown>
                    <MenuButton
                      color="primary"
                      variant="solid"
                      endDecorator={<ArrowDropDownIcon />}
                      size="sm"
                    >
                      {context.languagePicker("main.folder.viewRegulate.add")}
                    </MenuButton>
                    <Menu
                      size="sm"
                      placement="bottom-end"
                      sx={{ userSelect: "none" }}
                    >
                      <MenuItem onClick={() => setModalNewFolderOpen(true)}>
                        {context.languagePicker("main.folder.addMenu.newFolder")}
                      </MenuItem>
                      <MenuItem
                        onClick={() => setModalNewLinkOpen(true)}
                        disabled={folderName.length === 0}
                      >
                        {context.languagePicker("main.folder.addMenu.newLink")}
                      </MenuItem>
                      <MenuItem
                        onClick={() => setModalNewMarkdownOpen(true)}
                        disabled={folderName.length === 0}
                      >
                        {context.languagePicker("main.folder.addMenu.newMarkdown")}
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          setFormNewTextName(`${context.languagePicker("modal.tree.untitled")}.txt`);
                          setModalNewTextOpen(true);
                        }}
                        disabled={folderName.length === 0}
                      >
                        {context.languagePicker("main.folder.addMenu.newText")}
                      </MenuItem>
                      <MenuItem
                        onClick={() => setModalNewHareOpen(true)}
                        disabled={folderName.length === 0}
                      >
                        {context.languagePicker("main.folder.addMenu.newCard")}
                      </MenuItem>
                      <MenuItem
                        onClick={() => uploadRef.current.click()}
                        component="label"
                        disabled={folderName.length === 0}
                      >
                        {context.languagePicker("main.folder.addMenu.newFile")}
                      </MenuItem>
                      <ListDivider />
                      {type === "private"
                        && folderName.length > 0
                        && !folderName.includes("/")
                        && !context.isTempPass
                        && (
                          <MenuItem onClick={handleSecret}>
                            {context.secret.includes(folderName)
                              ? context.languagePicker("main.folder.addMenu.removeSecret")
                              : context.languagePicker("main.folder.addMenu.markSecret")}
                          </MenuItem>
                        )}
                      <MenuItem
                        onClick={() => handleFileAction("copy", [...selected])}
                        disabled={actionPending || !selected.size}
                        sx={{ display: { xs: "none", sm: "flex" } }}
                      >
                        {context.languagePicker("main.folder.addMenu.copy")}
                      </MenuItem>
                      <MenuItem
                        onClick={() => handleFileAction("cut", [...selected])}
                        disabled={actionPending || !selected.size}
                        sx={{ display: { xs: "none", sm: "flex" } }}
                      >
                        {context.languagePicker("main.folder.addMenu.cut")}
                      </MenuItem>
                      <MenuItem
                        onClick={() => handleFileAction("paste")}
                        disabled={
                          actionPending || !clipboard.items.length
                            || (!folderName && clipboard.items.some((item) => !item.directory))
                        }
                      >
                        {context.languagePicker("main.folder.addMenu.paste")}
                      </MenuItem>
                      <ListDivider sx={{ display: { xs: "none", sm: "block" } }} />
                      <MenuItem
                        color="danger"
                        onClick={() => handleFileAction("delete", [...selected])}
                        disabled={actionPending || !selected.size}
                        sx={{ display: { xs: "none", sm: "flex" } }}
                      >
                        {context.languagePicker("main.folder.addMenu.delete")}
                      </MenuItem>
                    </Menu>
                  </Dropdown>
                </FormControl>}
            </Box>
          </Box>
          <FileTable
            handleClickSort={handleClickSort}
            type={type}
            folderName={folderName}
            filesList={filesList}
            visibleFiles={visibleFiles}
            cutFiles={cutFiles}
            setModalFilename={setModalFilename}
            setModalFileLink={setModalFileLink}
            setModalRenameOpen={setModalRenameOpen}
            setModalRelinkOpen={setModalRelinkOpen}
            setModalDecryptOpen={setModalDecryptOpen}
            setFormNewFilenameText={setFormNewFilenameText}
            setFormRelinkText={setFormRelinkText}
            setFilesList={setFilesList}
            guard={guard}
            filesSorting={filesSorting}
            selected={selected}
            setSelected={setSelected}
            actionPending={actionPending}
            handleFileAction={handleFileAction}
          />
          <FileList
            type={type}
            folderName={folderName}
            filesList={filesList}
            visibleFiles={visibleFiles}
            cutFiles={cutFiles}
            setModalFilename={setModalFilename}
            setModalFileLink={setModalFileLink}
            setModalRenameOpen={setModalRenameOpen}
            setModalRelinkOpen={setModalRelinkOpen}
            setModalDecryptOpen={setModalDecryptOpen}
            setFormNewFilenameText={setFormNewFilenameText}
            setFormRelinkText={setFormRelinkText}
            setFilesList={setFilesList}
            disabled={actionPending || selected.size > 0}
            handleFileAction={handleFileAction}
          />
          {dragging && (
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                zIndex: 10,
                border: "2px dashed",
                borderColor: "neutral.400",
                borderRadius: "sm",
                bgcolor: "neutral.softBg",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                pointerEvents: "none",
              }}
            >
              <FileUploadOutlinedIcon
                sx={{
                  fontSize: 64,
                  color: "neutral.400"
                }}
              />
            </Box>
          )}
        </Box>}
      <ModalForm
        ref={buttonNewFolderRef}
        open={modalNewFolderOpen}
        disabled={modalNewFolderDisabled}
        loading={modalNewFolderLoading}
        handleClose={handleCloseNewFolder}
        handleClick={handleNewFolder}
        title={context.languagePicker("modal.form.new.title")}
        caption={context.languagePicker("modal.form.new.caption")}
        button={context.languagePicker("universal.button.submit")}
      >
        <SemiInput
          ref={newFolderNameRef}
          initValue={formNewFolderNameText}
          setValue={setFormNewFolderNameText}
          autoFocus
          autoComplete="off"
          placeholder={context.languagePicker("modal.form.new.placeholder")}
          handleEnter={() => buttonNewFolderRef.current?.click()}
        />
      </ModalForm>
      <ModalForm
        ref={buttonNewMarkdownRef}
        open={modalNewMarkdownOpen}
        disabled={modalNewMarkdownDisabled}
        loading={modalNewMarkdownLoading}
        handleClose={handleCloseNewMarkdown}
        handleClick={handleNewMarkdown}
        title={context.languagePicker("modal.form.newMarkdown.title")}
        caption={context.languagePicker("modal.form.newMarkdown.caption")}
        button={context.languagePicker("universal.button.submit")}
      >
        <SemiInput
          ref={newMarkdownRef}
          initValue={formNewMarkdownText}
          setValue={setFormNewMarkdownText}
          autoFocus
          autoComplete="off"
          placeholder={context.languagePicker("modal.form.newMarkdown.placeholder")}
          endDecorator=".md"
          handleEnter={() => buttonNewMarkdownRef.current?.click()}
        />
      </ModalForm>
      <ModalForm
        ref={buttonNewTextRef}
        open={modalNewTextOpen}
        disabled={modalNewTextDisabled}
        loading={modalNewTextLoading}
        handleClose={handleCloseNewText}
        handleClick={handleNewText}
        title={context.languagePicker("modal.form.newText.title")}
        caption={context.languagePicker("modal.form.newText.caption")}
        button={context.languagePicker("universal.button.submit")}
      >
        <SemiInput
          ref={newTextRef}
          initValue={formNewTextName}
          setValue={setFormNewTextName}
          selectBasename
          autoFocus
          autoComplete="off"
          placeholder={context.languagePicker("modal.form.newText.placeholder")}
          handleEnter={() => buttonNewTextRef.current?.click()}
        />
      </ModalForm>
      <ModalForm
        ref={buttonNewHareRef}
        open={modalNewHareOpen}
        disabled={modalNewHareDisabled}
        loading={modalNewHareLoading}
        handleClose={handleCloseNewHare}
        handleClick={handleNewHare}
        title={context.languagePicker("modal.form.newCard.title")}
        caption={context.languagePicker("modal.form.newCard.caption")}
        button={context.languagePicker("universal.button.submit")}
      >
        <SemiInput
          ref={newHareRef}
          initValue={formNewHareText}
          setValue={setFormNewHareText}
          autoFocus
          autoComplete="off"
          placeholder={context.languagePicker("modal.form.newCard.placeholder")}
          endDecorator=".hare"
          handleEnter={() => buttonNewHareRef.current?.click()}
        />
      </ModalForm>
      <ModalForm
        ref={buttonNewLinkRef}
        open={modalNewLinkOpen}
        disabled={modalNewLinkDisabled}
        loading={modalNewLinkLoading}
        handleClose={handleCloseNewLink}
        handleClick={handleNewLink}
        title={context.languagePicker("modal.form.newLink.title")}
        caption={context.languagePicker("modal.form.newLink.caption")}
        button={context.languagePicker("universal.button.submit")}
        spacing={1}
      >
        <FormControl>
          <FormLabel>{context.languagePicker("modal.form.newLink.filename")}</FormLabel>
          <SemiInput
            ref={newLinkNameRef}
            initValue={formNewLinkNameText}
            setValue={setFormNewLinkNameText}
            autoFocus
            autoComplete="off"
            placeholder={context.languagePicker("universal.placeholder.instruction.required")}
            endDecorator={context.metadata.platform === 'linux' ? '.desktop' : '.url'}
            handleEnter={() => newLinkURLRef.current?.focus()}
          />
        </FormControl>
        <FormControl>
          <FormLabel>{context.languagePicker("modal.form.newLink.url")}</FormLabel>
          <SemiInput
            ref={newLinkURLRef}
            initValue={formNewLinkURLText}
            setValue={setFormNewLinkURLText}
            autoComplete="off"
            placeholder={context.languagePicker("universal.placeholder.instruction.required")}
            handleEnter={() => buttonNewLinkRef.current?.click()}
          />
        </FormControl>
      </ModalForm>
      <ModalForm
        ref={buttonDecryptRef}
        open={modalDecryptOpen}
        loading={modalDecryptLoading}
        disabled={formPrivateKeyText.length === 0}
        handleClose={handleCloseDecrypt}
        handleClick={handleDecrypt}
        title={context.languagePicker("modal.form.decrypt.title")}
        caption={context.languagePicker("modal.form.decrypt.caption")}
        button={context.languagePicker("universal.button.submit")}
      >
        <SemiInput
          ref={privateKeyRef}
          initValue={formPrivateKeyText}
          setValue={setFormPrivateKeyText}
          autoFocus
          autoComplete="off"
          slotProps={{
            input: {
              type: "text",
              style: {
                WebkitTextSecurity: "disc"
              }
            }
          }}
          placeholder={context.languagePicker("modal.form.decrypt.placeholder")}
          error={formPrivateKeyError}
          handleEnter={() => buttonDecryptRef.current?.click()}
        />
      </ModalForm>
      <ModalForm
        ref={buttonRenameRef}
        open={modalRenameOpen}
        loading={modalRenameLoading}
        disabled={modalRenameDisabled}
        handleClose={handleCloseRename}
        handleClick={handleRename}
        title={context.languagePicker("modal.form.rename.title")}
        caption={context.languagePicker("modal.form.rename.caption")}
        button={context.languagePicker("universal.button.submit")}
      >
        <SemiInput
          ref={newFilenameRef}
          initValue={formNewFilenameText}
          setValue={setFormNewFilenameText}
          selectBasename
          autoFocus
          autoComplete="off"
          placeholder={context.languagePicker("modal.form.rename.placeholder")}
          handleEnter={() => buttonRenameRef.current?.click()}
        />
      </ModalForm>
      <ModalForm
        ref={buttonRelinkRef}
        open={modalRelinkOpen}
        loading={modalRelinkLoading}
        disabled={modalRelinkDisabled}
        handleClose={handleCloseRelink}
        handleClick={handleRelink}
        title={context.languagePicker("modal.form.relink.title")}
        caption={context.languagePicker("modal.form.relink.caption")}
        button={context.languagePicker("universal.button.submit")}
      >
        <SemiInput
          ref={relinkRef}
          initValue={formRelinkText}
          setValue={setFormRelinkText}
          autoFocus
          autoComplete="off"
          placeholder={context.languagePicker("modal.form.relink.placeholder")}
          handleEnter={() => buttonRelinkRef.current?.click()}
        />
      </ModalForm>
      <label role="button" ref={uploadRef}>
        <input
          hidden
          multiple
          type="file"
          onChange={(event) => {
            handleProprocessFile(event.target.files);
            event.target.value = null;
          }}
        />
      </label>
    </RouteField>
  )
}

export default FileExplorer;
