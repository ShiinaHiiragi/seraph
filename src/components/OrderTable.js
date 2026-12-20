import React from "react";
import Sheet from "@mui/joy/Sheet";
import Table from "@mui/joy/Table";

export default function OrderTable({ columns, bodyRef, children, ...props }) {
  const headerRef = React.useRef(null);
  const dragRef = React.useRef(null);
  const [ratios, setRatios] = React.useState({});
  const [tableWidth, setTableWidth] = React.useState(0);

  React.useLayoutEffect(() => {
    const header = headerRef.current;
    const updateWidth = () => setTableWidth(header.clientWidth);
    const observer = new ResizeObserver(updateWidth);
    observer.observe(header);
    updateWidth();
    return () => observer.disconnect();
  }, []);

  const [first, ...weighted] = columns;
  const available = Math.max(0, tableWidth - first.width);
  const total = weighted.reduce((sum, column) => sum + column.width, 0);
  const last = weighted[weighted.length - 1];
  let unit = available / total;
  let lastWidth = last.width * unit;
  if (last.fixedMinWidth !== undefined) {
    const middleWeight = total - last.width;
    const minUnit = Math.max(...weighted.slice(0, -1).map((column) => column.minWidth / column.width));
    const remaining = available - middleWeight * minUnit;
    lastWidth = Math.max(last.fixedMinWidth, Math.min(remaining, lastWidth));
    unit = Math.max(0, available - lastWidth) / middleWeight;
  }
  const initialWidths = [
    first.width,
    ...weighted.map((column) => column === last ? lastWidth : column.width * unit)
  ];
  const widths = initialWidths.map((width, index) => width * (ratios[index] ?? 1));
  const contentWidth = Math.round(widths.reduce((sum, width) => sum + width, 0));

  const handleResizeStart = (event, index) => {
    if (event.button !== 0 || !event.isPrimary || !initialWidths[index]) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      index,
      x: event.clientX,
      width: widths[index],
      initialWidth: initialWidths[index],
      minWidth: Math.min(columns[index].minWidth, initialWidths[index])
    };
  };

  const handleResize = (event) => {
    if (!dragRef.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { index, x, width, initialWidth, minWidth } = dragRef.current;
    const next = Math.max(minWidth, width + event.clientX - x);
    setRatios((current) => ({ ...current, [index]: next / initialWidth }));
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
          "--Table-rowWidth": contentWidth > tableWidth ? `${contentWidth}px` : "100%",
          ...Object.fromEntries(widths.map((width, index) => [
            `--Table-column${index}`, `${width}px`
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
            overflowX: contentWidth > tableWidth ? "auto" : "hidden",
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
              content: contentWidth < tableWidth ? '""' : "none",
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
                    onDoubleClick={() => setRatios((current) => ({ ...current, [index]: 1 }))}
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
