import React from 'react';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import List from '@mui/joy/List';
import ListItem from '@mui/joy/ListItem';
import ListItemContent from '@mui/joy/ListItemContent';
import ListDivider from '@mui/joy/ListDivider';
import { mobileListStyle } from "../interface/RouteField";
import GlobalContext from "../interface/constants";
import FileLink from "./FileLink";
import RowMenu from './RowMenu';

export default function FileList(props) {
  const {
    type,
    folderName,
    filesList,
    visibleFiles,
    cutFiles,
    setModalFilename,
    setModalFileLink,
    setModalRenameOpen,
    setModalRelinkOpen,
    setModalDecryptOpen,
    setFormNewFilenameText,
    setFormRelinkText,
    setFilesList,
    disabled,
    handleFileAction
  } = props;
  const context = React.useContext(GlobalContext);

  return (
    <Box sx={mobileListStyle}>
      {visibleFiles.map((item, index, self) => (
        <List
          key={index}
          size="sm"
          sx={{ '--ListItem-paddingX': 0 }}
        >
          <ListItem
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'start',
              opacity: cutFiles.has(item.name) ? 0.75 : 1
            }}
          >
            <ListItemContent sx={{ display: 'flex', gap: 2, alignItems: 'start' }}>
              <div>
                <Typography fontWeight={600} gutterBottom>
                  <FileLink type={type} folderName={folderName} item={item} />
                </Typography>
                <Typography level="body-xs" gutterBottom>
                  {context
                    .languagePicker("main.folder.listHint.createTime")
                    .format(item.time.timeFormat(
                      context.languagePicker("universal.time.dateFormat")
                        + " "
                        + context.languagePicker("universal.time.timeFormat")
                    ))}
                </Typography>
                <Typography level="body-xs" gutterBottom>
                  {context
                    .languagePicker("main.folder.listHint.modifiedTime")
                    .format(item.mtime.timeFormat(
                      context.languagePicker("universal.time.dateFormat")
                        + " "
                        + context.languagePicker("universal.time.timeFormat")
                    ))}
                </Typography>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    gap: 0.75,
                    mb: 1,
                  }}
                >
                  <Typography level="body-xs" component="span">
                    {item.type === "directory"
                      ? context.languagePicker("main.folder.items").format(item.size)
                      : item.size.sizeFormat()}
                  </Typography>
                  <Typography level="body-xs">&bull;</Typography>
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
                </Box>
              </div>
            </ListItemContent>
            {context.isAuthority &&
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
                disabled={disabled}
                handleFileAction={handleFileAction}
              />}
          </ListItem>
          {index !== self.length - 1 && <ListDivider />}
        </List>
      ))}
    </Box>
  );
}
