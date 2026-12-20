import React from "react";
import Box from "@mui/joy/Box";
import Checkbox from "@mui/joy/Checkbox";
import Link from "@mui/joy/Link";
import Typography from "@mui/joy/Typography";
import ArrowDropUpIcon from "@mui/icons-material/ArrowDropUp";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import GlobalContext, {
  serverBaseURL,
  reactionInterval
} from "../interface/constants";
import { filePath } from "../interface/file";
import OrderTable from "./OrderTable";
import FileLink from "./FileLink";
import RowMenu from "./RowMenu";
import ImagePreview from "./Preview"

export default function FileTable(props) {
  const {
    filesSorting,
    handleClickSort,
    type,
    folderName,
    filesList,
    sortedFilesList,
    setModalFilename,
    setModalFileLink,
    setModalRenameOpen,
    setModalRelinkOpen,
    setModalDecryptOpen,
    setFormNewFilenameText,
    setFormRelinkText,
    setFilesList,
    guard,
    searcher,
    setClipboard,
    setPublicFolders,
    setPrivateFolders
  } = props;
  const context = React.useContext(GlobalContext);

  const [selected, setSelected] = React.useState(() => new Set());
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

  const handleSelect = (name, checked) => {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) {
        next.add(name);
      } else {
        next.delete(name);
      }
      return next;
    });
  };

  const [preview, setPreview] = React.useState(null);
  const previewTimer = React.useRef(null);

  const closePreview = React.useCallback(() => {
    clearTimeout(previewTimer.current);
    previewTimer.current = null;
    setPreview(null);
  }, []);

  const handlePreview = React.useCallback((event, item) => {
    closePreview();
    if (
      !context.setting.file.preview.enable
        || event.pointerType !== "mouse"
        || item.link
        || !item.type?.startsWith("image/")
    ) {
      return;
    }

    const anchorEl = event.currentTarget;
    previewTimer.current = setTimeout(() => {
      previewTimer.current = null;
      if (anchorEl.isConnected) {
        const previewURL = new URL(filePath(type, folderName, item.name), serverBaseURL);
        previewURL.searchParams.set("thumbnail", "1");
        setPreview({ anchorEl, src: previewURL.href, name: item.name });
      }
    }, reactionInterval.medium);
  }, [context.setting.file.preview.enable, closePreview, type, folderName]);

  React.useEffect(() => {
    closePreview();
  }, [
    type,
    folderName,
    guard,
    sortedFilesList,
    filesSorting,
    context.isAuthority,
    closePreview
  ]);

  React.useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closePreview();
      }
    };

    window.addEventListener("scroll", closePreview, true);
    window.addEventListener("resize", closePreview);
    window.addEventListener("blur", closePreview);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(previewTimer.current);
      window.removeEventListener("scroll", closePreview, true);
      window.removeEventListener("resize", closePreview);
      window.removeEventListener("blur", closePreview);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closePreview]);

  const renderSortHeader = (field) => (
    <Link
      underline="none"
      color={guard[0].length ? "neutral" : "primary"}
      component="button"
      onClick={() => {
        if (guard[0].length === 0) {
          handleClickSort(field);
        }
      }}
      sx={{ cursor: guard[0].length ? "default" : "pointer" }}
      fontWeight="lg"
      endDecorator={
        guard[0] === "" && filesSorting[0] === field
          ? filesSorting[1]
          ? <ArrowDropDownIcon />
          : <ArrowDropUpIcon />
          : null
      }
    >
      {context.languagePicker(`main.folder.tableColumn.${field}`)}
    </Link>
  );

  const columns = [
    {
      width: 60,
      resizable: false,
      header: context.isAuthority && (
        <Checkbox
          size="sm"
          disabled={!visibleFiles.length}
          checked={selected.size > 0 && selected.size === visibleFiles.length}
          indeterminate={selected.size > 0 && selected.size < visibleFiles.length}
          onChange={(event) => setSelected(new Set(
            event.target.checked ? visibleFiles.map((item) => item.name) : []
          ))}
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)"
          }}
        />
      )
    },
    { width: 140, minWidth: 140, header: renderSortHeader("name") },
    { width: 60, minWidth: 65, header: renderSortHeader("size") },
    { width: 100, minWidth: 110, header: renderSortHeader("type") },
    { width: 110, minWidth: 130, header: renderSortHeader("time") }
  ];
  if (context.isAuthority) {
    columns.push({
      width: 100,
      minWidth: 45,
      fixedMinWidth: 45,
      header: context.languagePicker("main.folder.tableColumn.operation"),
      hideDivider: true
    });
  }

  return (
    <>
      <OrderTable columns={columns}>
        {visibleFiles.map((item) => (
          <tr key={item.name}>
            <td>
              {context.isAuthority && (
                <Checkbox
                  size="sm"
                  checked={selected.has(item.name)}
                  onChange={(event) => handleSelect(item.name, event.target.checked)}
                  sx={{ display: "flex", width: "fit-content", mx: "auto" }}
                />
              )}
            </td>
            <td>
              <Typography level="body-xs">
                <FileLink
                  type={type}
                  folderName={folderName}
                  item={item}
                  onPointerEnter={(event) => handlePreview(event, item)}
                  onPointerLeave={closePreview}
                  onPointerDown={closePreview}
                  onClick={closePreview}
                />
              </Typography>
            </td>
            <td>
              <Typography level="body-xs">
                {item.type === "directory"
                  ? context.languagePicker("main.folder.items").format(item.size)
                  : item.size.sizeFormat()}
              </Typography>
            </td>
            <td>
              <Typography level="body-xs">
                {item.type === "directory"
                  ? context.languagePicker("main.folder.viewRegulate.directory")
                  : item.link
                  ? context.languagePicker("main.folder.viewRegulate.link")
                  : item.name.endsWith(".srph")
                  ? context.languagePicker("main.folder.viewRegulate.encrypt")
                  : item.name.endsWith(".hare")
                  ? context.languagePicker("main.folder.viewRegulate.card")
                  : item.type === "unknown"
                  ? context.languagePicker("main.folder.viewRegulate.unknown")
                  : item.type}
              </Typography>
            </td>
            <td>
              <Typography level="body-xs">
                {item.time.timeFormat(
                  context.languagePicker("universal.time.dateFormat")
                    + " "
                    + context.languagePicker("universal.time.timeFormat")
                )}
              </Typography>
            </td>
            {context.isAuthority && <td>
              <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                <RowMenu
                  type={type}
                  folderName={folderName}
                  item={item}
                  filesList={filesList}
                  setModalFilename={setModalFilename}
                  setModalFileLink={setModalFileLink}
                  setModalRenameOpen={setModalRenameOpen}
                  setModalRelinkOpen={setModalRelinkOpen}
                  setModalDecryptOpen={setModalDecryptOpen}
                  setFormNewFilenameText={setFormNewFilenameText}
                  setFormRelinkText={setFormRelinkText}
                  setFilesList={setFilesList}
                  setClipboard={setClipboard}
                  setPublicFolders={setPublicFolders}
                  setPrivateFolders={setPrivateFolders}
                />
              </Box>
            </td>}
          </tr>
        ))}
      </OrderTable>
      {preview && <ImagePreview key={preview.src} {...preview} />}
    </>
  );
}
