import React from "react";
import { useNavigate } from "react-router-dom";
import Divider from "@mui/joy/Divider";
import Menu from "@mui/joy/Menu";
import MenuButton from "@mui/joy/MenuButton";
import MenuItem from "@mui/joy/MenuItem";
import Dropdown from "@mui/joy/Dropdown";
import IconButton from "@mui/joy/IconButton";
import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import GlobalContext, {
  defaultClipboard,
  toast,
  request,
  Status,
  pathEqual,
  serverBaseURL
} from "../interface/constants";
import { canOpenWithCode, filePath } from "../interface/file";

export default function RowMenu(props) {
  const {
    type,
    folderName,
    item,
    filesList,
    setModalFilename,
    setModalFileLink,
    setModalRenameOpen,
    setModalRelinkOpen,
    setModalDecryptOpen,
    setFormNewFilenameText,
    setFormRelinkText,
    setFilesList,
    setClipboard,
    setPublicFolders,
    setPrivateFolders
  } = props;
  const { name: filename, type: fileType, link: fileLink } = item;
  const path = filePath(type, folderName, filename);
  const context = React.useContext(GlobalContext);
  const navigate = useNavigate();

  const handleToggleRename = React.useCallback(() => {
    setModalFilename(filename)
    setFormNewFilenameText(filename);
    setModalRenameOpen(true);
  }, [setModalFilename, setFormNewFilenameText, setModalRenameOpen, filename]);

  const handleToggleRelink = React.useCallback(() => {
    setModalFilename(filename)
    setModalFileLink(fileLink);
    setFormRelinkText(fileLink);
    setModalRelinkOpen(true);
  }, [
    setModalFilename,
    setModalFileLink,
    setFormRelinkText,
    setModalRelinkOpen,
    filename,
    fileLink
  ]);

  const handleToggleDecrypt = React.useCallback(() => {
    setModalFilename(filename);
    setModalDecryptOpen(true);
  }, [setModalFilename, setModalDecryptOpen, filename]);

  const handleCopy = React.useCallback(() => {
    toast.promise(new Promise((resolve, reject) => {
      request("POST/file/copy", {
        type: type,
        folderName: folderName,
        filename: filename
      }, undefined, reject)
        .then((data) => {
          setClipboard({
            permanent: true,
            directory: data.directory,
            path: [type, folderName, filename]
          })
          resolve();
        })
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.copy")
        .format(filename),
      error: (data) => data
    })
  }, [
    context,
    type,
    filename,
    folderName,
    setClipboard
  ]);

  const handleCut = React.useCallback(() => {
    toast.promise(new Promise((resolve, reject) => {
      request("POST/file/cut", {
        type: type,
        folderName: folderName,
        filename: filename
      }, undefined, reject)
        .then((data) => {
          setClipboard({
            permanent: false,
            directory: data.directory,
            path: [type, folderName, filename]
          })
          resolve();
        })
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.cut")
        .format(filename),
      error: (data) => data
    })
  }, [
    context,
    type,
    filename,
    folderName,
    setClipboard
  ]);

  const handleDelete = React.useCallback((type, folderName, filename) => {
    toast.promise(new Promise((resolve, reject) => {
      request("POST/file/delete", {
        type: type,
        folderName: folderName,
        filename: filename
      }, undefined, reject)
        .then((data) => {
          if (data.clear) {
            setClipboard({ ...defaultClipboard });
          }
          if (type === "private" && folderName.length === 0) {
            context.setSecret(
              (secret) =>
                secret.filter((item) => item !== filename)
            );
          }

          if (pathEqual(`/${type}/${folderName}`)) {
            setFilesList((filesList) => filesList.filter(
              (item) => item.name !== filename
            ));
          }
          if (folderName.length === 0) {
            (type === "private" ? setPrivateFolders : setPublicFolders)(
              (folders) => folders.filter((item) => item !== filename)
            )
          }
          resolve();
        })
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.delete")
        .format(filename),
      error: (data) => data
    })
  }, [
    context,
    setFilesList,
    setPublicFolders,
    setPrivateFolders,
    setClipboard
  ])

  const handleEncrypt = React.useCallback(() => {
    toast.promise(new Promise((resolve, reject) => {
      request("POST/file/encrypt", {
        type: type,
        folderName: folderName,
        filename: filename
      }, undefined, reject)
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathEqual(`/${type}/${folderName}`)) {
            setFilesList((filesList) => [
              ...filesList,
              newInfo
            ]);
          }
          resolve();
        })
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.encrypt")
        .format(filename),
      error: (data) => data
    })
  }, [
    context,
    type,
    filename,
    folderName,
    setFilesList
  ]);

  const handleCompress = React.useCallback(() => {
    toast.promise(new Promise((resolve, reject) => {
      request("POST/file/zip", {
        type: type,
        folderName: folderName,
        filename: filename
      }, undefined, reject)
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathEqual(`/${type}/${folderName}`)) {
            setFilesList((filesList) => [
              ...filesList,
              newInfo
            ]);
          }
          resolve();
        })
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.compress")
        .format(filename),
      error: (data) => data
    })
  }, [
    context,
    type,
    filename,
    folderName,
    setFilesList
  ]);

  const handleExtract = React.useCallback(() => {
    toast.promise(new Promise((resolve, reject) => {
      request("POST/file/unzip", {
        type: type,
        folderName: folderName,
        filename: filename
      }, undefined, reject)
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathEqual(`/${type}/${folderName}`)) {
            setFilesList((filesList) => [
              ...filesList,
              newInfo
            ]);
          }
          resolve();
        })
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.extract")
        .format(filename),
      error: (data) => data
    })
  }, [
    context,
    type,
    filename,
    folderName,
    setFilesList
  ])

  const handleEpub = React.useCallback(() => {
    toast.promise(new Promise((resolve, reject) => {
      request("POST/file/epub", {
        type: type,
        folderName: folderName,
        filename: filename
      }, {
        [Status.execErrCode.ExtensionError]: (data) => {
          console.log(data.stderr);
        }
      }, reject)
        .then((data) => {
          const { statusCode, errorCode, ...newInfo } = data;
          if (pathEqual(`/${type}/${folderName}`)) {
            setFilesList((filesList) => [
              ...filesList,
              newInfo
            ]);
          }
          resolve();
        })
    }), {
      loading: context.languagePicker("modal.toast.plain.generalReconfirm"),
      success: context
        .languagePicker("modal.toast.success.epub")
        .format(filename),
      error: (data) => data
    })
  }, [
    context,
    type,
    filename,
    folderName,
    setFilesList
  ])

  return (
    <Dropdown>
      <MenuButton
        slots={{ root: IconButton }}
        slotProps={{ root: { variant: "plain", color: "neutral", size: "sm" } }}
      >
        <MoreHorizRoundedIcon sx={{ display: { xs: "none", sm: "inline-flex" } }} />
        <MoreVertRoundedIcon sx={{ display: { xs: "inline-flex", sm: "none" } }} />
      </MenuButton>
      <Menu size="sm" sx={{ minWidth: 140 }}>
        {canOpenWithCode(item) && (
          <MenuItem onClick={() => navigate(`/code${path}`)}>
            {context.languagePicker("main.folder.rowMenu.code")}
          </MenuItem>
        )}
        <MenuItem onClick={handleToggleRename}>
          {context.languagePicker("main.folder.rowMenu.rename")}
        </MenuItem>
        {fileLink && (
          <MenuItem onClick={handleToggleRelink}>
            {context.languagePicker("main.folder.rowMenu.relink")}
          </MenuItem>)}
        <MenuItem onClick={handleCopy}>
          {context.languagePicker("main.folder.rowMenu.copy")}
        </MenuItem>
        <MenuItem onClick={handleCut}>
          {context.languagePicker("main.folder.rowMenu.cut")}
        </MenuItem>
        <MenuItem
          component="a"
          target="_blank"
          href={new URL(path, serverBaseURL).href + "?download=1"}
        >
          {context.languagePicker("main.folder.rowMenu.download")}
        </MenuItem>
        {folderName.length > 0 && <Divider />}
        {fileType !== "directory"
          && folderName.length > 0
          && (
            <MenuItem
              onClick={handleEncrypt}
              disabled={
                context.metadata.salt.length === 0
                  || filesList.some((item) => item.name === filename + ".srph")
              }
            >
              {context.languagePicker("main.folder.rowMenu.encrypt")}
            </MenuItem>
          )}
        {fileType !== "directory"
          && filename.endsWith(".srph")
          && folderName.length > 0
          && (
            <MenuItem
              onClick={handleToggleDecrypt}
              disabled={
                filesList.some((item) =>
                  item.name === filename.split(".").slice(0, -1).join("."))
              }
            >
              {context.languagePicker("main.folder.rowMenu.decrypt")}
            </MenuItem>
          )}
        {fileType === "directory"
          && folderName.length > 0
          && (
            <MenuItem
              onClick={handleCompress}
              disabled={filesList.some((item) => item.name === filename + ".zip")}
            >
              {context.languagePicker("main.folder.rowMenu.compress")}
            </MenuItem>
          )}
        {fileType === "application/zip"
          && folderName.length > 0
          && (
            <MenuItem
              onClick={handleExtract}
              disabled={
                filename.length <= 4 || filesList.some((item) =>
                  item.name === filename.split(".").slice(0, -1).join(".")
                )
              }
            >
              {context.languagePicker("main.folder.rowMenu.extract")}
            </MenuItem>
          )}
        {fileType === "application/epub+zip"
          && folderName.length > 0
          && context.setting.epub.enable
          && (
            <MenuItem
              onClick={handleEpub}
              disabled={
                filename.length <= 5 || filesList.some((item) =>
                  item.name === filename.split(".").slice(0, -1).join(".")
                )
              }
            >
              {context.languagePicker("main.folder.rowMenu.epub")}
            </MenuItem>
          )}
        {fileType.startsWith("image/") && (
          <MenuItem
            onClick={() => {
              navigator.clipboard.writeText(`![1.00](/${type}/${folderName}/${filename})`)
                .then(() => toast.success(context.languagePicker("modal.toast.success.image")));
            }}
          >
            {context.languagePicker("main.folder.rowMenu.copyImage")}
          </MenuItem>
        )}
        <Divider />
        <MenuItem
          color="danger"
          onClick={() => {
            context.setModalReconfirm({
              open: true,
              captionFirstHalf: context
                .languagePicker("modal.reconfirm.captionFirstHalf.deleteFile")
                .format(filename),
              handleAction: () => handleDelete(type, folderName, filename)
            })
          }}
        >
          {context.languagePicker("main.folder.rowMenu.delete")}
        </MenuItem>
      </Menu>
    </Dropdown>
  );
}
