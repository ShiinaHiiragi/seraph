import { Link as RouterLink } from "react-router-dom";
import Link from "@mui/joy/Link";
import { serverBaseURL } from "../interface/constants";
import { filePath, fileRoute } from "../interface/file";

const FileLink = ({ type, folderName, item, ...props }) => {
  if (item.link) {
    return <Link target="_blank" component={RouterLink} to={item.link}>{item.name}</Link>;
  }
  const path = filePath(type, folderName, item.name);
  const route = fileRoute(item, path);
  return route
    ? <Link component={RouterLink} to={route} {...props}>{item.name}</Link>
    : <Link target="_blank" href={new URL(path, serverBaseURL).href} {...props}>{item.name}</Link>;
};

export default FileLink;
