import React from "react";
import Sheet from "@mui/joy/Sheet";
import Table from "@mui/joy/Table";

export default function OrderTable({ widths, children, ...props }) {
  const total = widths.reduce((sum, width) => sum + width, 0);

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
            overflowX: "hidden",
            scrollbarGutter: "stable"
          },
          "& > thead": {
            flexShrink: 0,
            overflowY: "hidden",
            bgcolor: "var(--TableCell-headBackground)",
            borderBottom: "1px solid var(--TableCell-borderColor)"
          },
          "& > thead th:not(:first-child)": {
            padding: "12px 6px"
          },
          "& > tbody": {
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overflowWrap: "anywhere"
          },
          "& > thead > tr, & > tbody > tr": {
            display: "table",
            tableLayout: "fixed",
            width: "100%",
            ...Object.fromEntries(widths.map((width, index) => [
              `& > :nth-child(${index + 1})`,
              { width: `${width / total * 100}%` }
            ]))
          }
        }}
      >
        {children}
      </Table>
    </Sheet>
  );
}
