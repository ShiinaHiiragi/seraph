import React from "react";
import Box from "@mui/joy/Box";
import Input from "@mui/joy/Input";
import SearchIcon from "@mui/icons-material/Search";
import { Popper } from "@mui/base/Popper";
import { ClickAwayListener } from "@mui/base/ClickAwayListener";
import GlobalContext, { request, toast } from "../interface/constants";

export const popupOptions = {
  strategy: "fixed",
  modifiers: [{
    name: "computeStyles",
    options: { gpuAcceleration: false, adaptive: false }
  }]
};

export const popupScrollbar = {
  "&::-webkit-scrollbar": {
    width: "6px",
    height: "6px"
  },
  "&::-webkit-scrollbar-button": { display: "none" },
  "&::-webkit-scrollbar-track": {
    borderRadius: 0,
    backgroundColor: "var(--joy-palette-background-body)"
  },
  "&::-webkit-scrollbar-thumb": {
    borderRadius: 0,
    backgroundColor: "var(--joy-palette-scrollbarThumb)"
  },
  "@supports not selector(::-webkit-scrollbar)": {
    scrollbarWidth: "thin",
    scrollbarColor: "var(--joy-palette-scrollbarThumb) var(--joy-palette-background-body)"
  }
};

const normalizeEncoding = (name) => name.toLowerCase().replace(/[-_\s]/g, "");

const FormatMenu = ({ value, items, disabled, onChange, searchable, placeholder }) => {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const anchorRef = React.useRef(null);
  const keyword = normalizeEncoding(query);
  const options = keyword ? items.filter((item) => normalizeEncoding(item).includes(keyword)) : items;

  const handleSelect = (item) => {
    setOpen(false);
    if (item !== value) onChange(item);
  };

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box sx={{ height: "100%" }}>
        <Box
          component="button"
          type="button"
          ref={anchorRef}
          disabled={disabled}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setQuery("");
            setOpen((open) => !open);
          }}
          sx={{
            px: { xs: 1, md: 1.5 },
            py: 0,
            border: 0,
            height: "100%",
            fontFamily: "inherit",
            fontSize: "0.9rem",
            whiteSpace: "nowrap",
            color: "var(--joy-palette-neutral-600)",
            bgcolor: "transparent",
            "&:hover:not(:disabled)": {
              cursor: "pointer",
              bgcolor: "neutral.softHoverBg"
            }
          }}
        >
          {value === "Mixed" ? "CR/LF" : value}
        </Box>
        <Popper
          open={open && !disabled}
          popperOptions={popupOptions}
          anchorEl={anchorRef.current}
          placement="top-end"
          style={{ zIndex: 1300 }}
        >
          <Box
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false);
            }}
            sx={{
              display: "flex",
              flexDirection: "column",
              pt: 1,
              width: searchable ? 240 : 120,
              maxWidth: "calc(100vw - 32px)",
              maxHeight: "min(360px, 60vh)",
              overflow: "hidden",
              bgcolor: "var(--joy-palette-background-popup)",
              border: "1px solid var(--joy-palette-neutral-outlinedBorder)",
              borderRadius: "sm",
              boxShadow: "xs"
            }}
          >
            {searchable && (
              <Input
                size="sm"
                autoFocus={window.matchMedia("(pointer: fine)").matches}
                autoComplete="off"
                placeholder={placeholder}
                startDecorator={<SearchIcon />}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && options.length === 1) {
                    handleSelect(options[0]);
                  }
                }}
                sx={{ mx: 1, flexShrink: 0 }}
              />
            )}
            <Box
              sx={{
                pt: searchable ? 1 : 0,
                pb: 1,
                minHeight: 0,
                overflowY: "auto",
                ...popupScrollbar
              }}
            >
              {options.map((item) => (
                <Box
                  component="button"
                  type="button"
                  key={item}
                  onClick={() => handleSelect(item)}
                  sx={{
                    display: "block",
                    width: "100%",
                    px: 2,
                    py: 0.75,
                    border: 0,
                    textAlign: "left",
                    fontFamily: "inherit",
                    fontSize: "0.85rem",
                    color: item === value ? "primary.plainColor" : "text.secondary",
                    bgcolor: item === value ? "neutral.softBg" : "transparent",
                    "&:hover": {
                      cursor: "pointer",
                      bgcolor: "neutral.softHoverBg"
                    }
                  }}
                >
                  {item}
                </Box>
              ))}
            </Box>
          </Box>
        </Popper>
      </Box>
    </ClickAwayListener>
  );
};

const TextFormat = ({
  editor, feature, file, format, hasChanges, saving, reopening, setReopening,
  getSnapshot, onReopen, onChange, children
}) => {
  const { languagePicker, setModalReconfirm } = React.useContext(GlobalContext);
  const activeRef = React.useRef(false);

  React.useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      setReopening(false);
    };
  }, [setReopening]);

  const handleEncoding = (encoding) => {
    if (format.originalBom && (encoding === "UTF-8" || encoding === "UTF-8 BOM")) {
      onChange({ ...format, bom: encoding === "UTF-8 BOM", manual: true });
      return;
    }
    const snapshot = getSnapshot();
    const reopen = () => {
      if (!activeRef.current) return;
      setReopening(true);
      request(
        `GET/utility/${editor}/load`,
        { ...file, encoding },
        { "": () => activeRef.current && setReopening(false) }
      ).then((data) => {
        if (!activeRef.current) return;
        setReopening(false);
        if (data.invalidEncoding) {
          toast.error(languagePicker("modal.toast.warning.invalidEncoding"));
        } else if (getSnapshot() === snapshot) {
          onReopen(data);
        }
      });
    };
    if (hasChanges(snapshot)) {
      setModalReconfirm({
        open: true,
        caption: languagePicker("modal.reconfirm.caption.switchEncoding"),
        handleAction: reopen
      });
    } else {
      reopen();
    }
  };

  return (
    <Box sx={{ ml: "auto", height: "100%", display: "flex", flexShrink: 0 }}>
      {children}
      {feature.encoding && (
        <FormatMenu
          searchable
          placeholder={languagePicker("main.code.search")}
          value={format.bom ? "UTF-8 BOM" : format.encoding}
          items={format.originalBom ? ["UTF-8 BOM", ...format.encodings] : format.encodings}
          disabled={!file || saving || reopening || (format.encodings.length === 1 && !format.originalBom)}
          onChange={handleEncoding}
        />
      )}
      {feature.crlf && (
        <FormatMenu
          value={format.ending}
          items={["LF", "CRLF"]}
          disabled={saving || reopening}
          onChange={(ending) => onChange({ ...format, ending })}
        />
      )}
    </Box>
  );
};

export default TextFormat;
