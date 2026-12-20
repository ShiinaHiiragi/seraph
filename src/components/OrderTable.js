import React from "react";
import Sheet from "@mui/joy/Sheet";
import Table from "@mui/joy/Table";

export default function OrderTable({ columns, bodyRef, children, ...props }) {
  const headerRef = React.useRef(null);
  const dragRef = React.useRef(null);
  const [sizes, setSizes] = React.useState({});
  const fixedWidth = columns[0].width;
  const total = columns.slice(1).reduce((sum, column) => sum + column.width, 0);
  const widths = columns.map((column, index) => sizes[index] ?? column.width);
  const contentWidth = widths.slice(1).reduce((sum, width) => sum + width, 0);

  const handleResizeStart = (event, index) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const scale = total / (headerRef.current.clientWidth - fixedWidth);
    dragRef.current = {
      index,
      x: event.clientX,
      width: widths[index],
      minWidth: Math.min(columns[index].minWidth * scale, columns[index].width),
      scale
    };
  };

  const handleResize = (event) => {
    if (!dragRef.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { index, x, width, minWidth, scale } = dragRef.current;
    const next = Math.max(minWidth, width + (event.clientX - x) * scale);
    setSizes((current) => ({ ...current, [index]: next }));
  };

  return (
    <Sheet
      className="OrderTableContainer"
      variant="outlined"
      sx={{
        display: { xs: "none", sm: "block" },
        width: "100%",
        height: "100%",
        borderRadius: "sm",
        flexShrink: 1,
        minHeight: 0,
        overflow: "hidden"
      }}
      {...props}
    >
      <Table
        hoverRow
        style={{
          "--Table-unit": `calc((100cqw - ${fixedWidth}px) / ${total})`,
          "--Table-rowWidth": `calc(100% + var(--Table-unit) * ${Math.max(0, contentWidth - total)})`,
          ...Object.fromEntries(widths.map((width, index) => [
            `--Table-column${index}`,
            index === 0 ? `${fixedWidth}px` : `calc(var(--Table-unit) * ${width})`
          ]))
        }}
        sx={{
          "--TableCell-headBackground": "var(--joy-palette-background-level1)",
          "--Table-headerUnderlineThickness": "0px",
          "--TableRow-hoverBackground": "var(--joy-palette-background-level1)",
          "--TableCell-paddingY": "4px",
          "--TableCell-paddingX": "8px",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          "& > thead, & > tbody": {
            display: "block",
            containerType: "inline-size",
            minWidth: 0,
            scrollbarGutter: "stable"
          },
          "& > thead": {
            flexShrink: 0,
            overflow: "hidden",
            bgcolor: "var(--TableCell-headBackground)",
            borderBottom: "1px solid var(--TableCell-borderColor)"
          },
          "& > thead th": {
            position: "relative",
            "&:not(:first-child)": { padding: "12px 6px" }
          },
          "& .ColumnResize": {
            position: "absolute",
            top: 0,
            right: 0,
            bottom: 0,
            width: "8px",
            cursor: "col-resize",
            touchAction: "none",
            "&::after": {
              content: '""',
              position: "absolute",
              inset: "25% 0 25% auto",
              width: "1px",
              bgcolor: "divider"
            },
            "&:hover::after, &:active::after": {
              insetBlock: 0,
              width: "2px",
              bgcolor: "primary.500"
            }
          },
          "& > tbody": {
            flex: 1,
            minHeight: 0,
            overflowX: contentWidth > total ? "auto" : "hidden",
            overflowY: "auto",
            overflowWrap: "anywhere",
            "&:empty::after": {
              content: '""',
              display: "block",
              width: "var(--Table-rowWidth)",
              height: "1px"
            }
          },
          "& > thead > tr, & > tbody > tr": {
            display: "table",
            tableLayout: "fixed",
            width: "var(--Table-rowWidth)",
            "&::after": {
              content: contentWidth < total ? '""' : "none",
              display: "table-cell"
            },
            ...Object.fromEntries(columns.map((column, index) => [
              `& > :nth-child(${index + 1})`,
              { width: `var(--Table-column${index})` }
            ]))
          },
          "& > tbody > tr:not(:last-child)::after": {
            borderBottom: "1px solid var(--TableCell-borderColor)"
          }
        }}
      >
        <thead ref={headerRef}>
          <tr>
            {columns.map((column, index) => (
              <th key={index}>
                {column.header}
                {column.resizable !== false && (
                  <span
                    className="ColumnResize"
                    style={column.hideDivider ? { opacity: 0 } : undefined}
                    onPointerDown={(event) => handleResizeStart(event, index)}
                    onPointerMove={handleResize}
                    onLostPointerCapture={() => { dragRef.current = null; }}
                    onDoubleClick={() => setSizes((current) => ({ ...current, [index]: column.width }))}
                  />
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody
          ref={bodyRef}
          onScroll={(event) => {
            headerRef.current.scrollLeft = event.currentTarget.scrollLeft;
          }}
        >
          {children}
        </tbody>
      </Table>
    </Sheet>
  );
}
