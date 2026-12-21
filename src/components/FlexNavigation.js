import React from "react";
import { styled } from "@mui/joy/styles";
import { reactionInterval } from "../interface/constants";

const navigationWidthKey = "seraph.navWidth";
const navigationMinWidth = 228;
const navigationDefaultWidth = 285;
const navigationBreakpoint = 1000;
const navigationMaxPercent = navigationDefaultWidth * 100 / navigationBreakpoint;
const navigationMaxSlope = navigationDefaultWidth / navigationBreakpoint;

const readNavigationSize = () => {
  try {
    const size = JSON.parse(localStorage.getItem(navigationWidthKey));
    if (
      Number.isFinite(size?.max)
        && size.max >= navigationMinWidth
        && size.max < navigationDefaultWidth
    ) {
      return { max: size.max };
    }
    if (Number.isFinite(size?.slope) && size.slope > 0 && size.slope <= navigationMaxSlope) {
      return { slope: size.slope };
    }
  } catch {
    return null;
  }
  return null;
};

const NavigationResize = styled('div')(({ theme }) => ({
  position: "relative",
  zIndex: 1,
  width: "8px",
  marginInline: "-4px",
  flexShrink: 0,
  cursor: "col-resize",
  touchAction: "none",
  [theme.breakpoints.down("md")]: {
    display: "none"
  },
  "&::after": {
    content: '""',
    position: "absolute",
    inset: "0 3px",
    opacity: 0,
    backgroundColor: "var(--joy-palette-primary-500)"
  },
  "&:hover::after": {
    opacity: 1,
    transition: `opacity 0s ${reactionInterval.medium}ms`
  },
  "&:active::after": {
    opacity: 1,
    transition: "none"
  }
}));

const FlexNavigation = ({ children, className }) => {
  const [size, setSize] = React.useState(readNavigationSize);
  const [dragWidth, setDragWidth] = React.useState(null);
  const navigationRef = React.useRef(null);
  const dragRef = React.useRef(null);
  const width = size?.slope
    ? `calc(${navigationDefaultWidth}px + max(0px, 100% - ${navigationBreakpoint}px) * ${size.slope})`
    : size?.max;

  const saveSize = (next) => {
    setSize(next);
    try {
      if (next) {
        localStorage.setItem(navigationWidthKey, JSON.stringify(next));
      } else {
        localStorage.removeItem(navigationWidthKey);
      }
    } catch {
      return;
    }
  };

  const handleResizeStart = (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      x: event.clientX,
      width: navigationRef.current.getBoundingClientRect().width
    };
  };

  const handleResize = (event) => {
    if (!dragRef.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const next = dragRef.current.width + event.clientX - dragRef.current.x;
    setDragWidth(Math.max(navigationMinWidth, next));
  };

  const handleResizeEnd = (event) => {
    if (!dragRef.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { x, width } = dragRef.current;
    if (event.clientX === x) return;
    const maxWidth = window.innerWidth * navigationMaxPercent / 100;
    if (maxWidth <= navigationMinWidth) return;
    const target = Math.max(navigationMinWidth, Math.min(width + event.clientX - x, maxWidth));
    if (Math.abs(target - width) < 0.02) return;
    if (target < Math.min(navigationDefaultWidth, maxWidth)) {
      saveSize({ max: target });
    } else if (target > navigationDefaultWidth) {
      const slope = (target - navigationDefaultWidth) / (window.innerWidth - navigationBreakpoint);
      saveSize({ slope: Math.min(slope, navigationMaxSlope) });
    } else {
      saveSize(null);
    }
  };

  return (
    <React.Fragment>
      <div ref={navigationRef} className={className} style={{ width: dragWidth ?? width }}>
        {children}
      </div>
      <NavigationResize
        onPointerDown={handleResizeStart}
        onPointerMove={handleResize}
        onPointerUp={handleResizeEnd}
        onLostPointerCapture={() => {
          dragRef.current = null;
          setDragWidth(null);
        }}
        onDoubleClick={() => saveSize(null)}
      />
    </React.Fragment>
  );
};

export { navigationDefaultWidth, navigationMinWidth, navigationMaxPercent };
export default FlexNavigation;
