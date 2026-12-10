import * as React from 'react';
import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import ExpandMoreFilled from './NavbarImages/ExpandMoreFilled.png';
import Avatar from '@mui/material/Avatar';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
// import ListItemIcon from '@mui/material/ListItemIcon';
import Divider from '@mui/material/Divider';
import Logout from '../Logout/Logout';
import Logo from "./sbTextFixed.png";
import Settings from '@mui/icons-material/Settings';
import InstallAppButton from '../Components/InstallAppButton';
import NotificationsIcon from '@mui/icons-material/Notifications';

// For further documentation look inside the README

/**
 * Creates a function, ButtonAppBar.
 * 
 * @function ButtonAppBar
 * @param {Object} props - The properties passed to this navigation component.
 * @param {string | undefined} [props.userName] - Optional. The name of the currently logged-in user, displayed in the
 *  navigation bar. May be explicitly undefined: AppState passes through its own optional userName prop.
 * @param {function} props.setNewTab - A callback used for in-app navigation. Triggered when the user selects:
 *  - "My account"
 *  - "Privacy Policy"
 * @param {function} props.logout - Function passed to the <Logout> component to log the user out.
*
 * @property {HTMLElement|null} anchorEl - (React state) The element that the account dropdown menu is anchored to.
 * @property {boolean} open - Derived state that indicates whether the dropdown menu is currently open.
 */

interface ButtonAppBarProps {
    // `| undefined` is required under exactOptionalPropertyTypes: AppState passes
    // this through from its own optional userName prop.
    userName?: string | undefined;
    setNewTab: (tab: string) => void;
    logout: () => void;
    isAdmin?: boolean;
}

export default function ButtonAppBar(props: ButtonAppBarProps) {
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);

    /**
   * @method handleClick - Opens the user account dropdown menu by setting `anchorEl` to the clicked element.
   * @param {*} event - the input event.
   */
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  /**
   * @method handleClose - Closes the user account dropdown menu by clearing `anchorEl`.
   */
  const handleClose = () => {
    setAnchorEl(null);
  };

  

  return (
    <Box className="navbar" sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Toolbar sx={{
          backgroundColor:"var(--navbar-bg)", 
          py:".1rem", 
          px:{xs:"0.25rem",md:"1rem"},
          display: "flex", 
          justifyContent: "space-between"}}>
          <Box
            component="img" sx={{height: 48, }}
            alt="SkillBuilder logo"
            src={Logo}
          />
          {/* Mobile keeps it here, next to the logo; desktop moves it into
              the right-hand group below, beside the account name, instead. */}
          <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
            <InstallAppButton size="small" />
          </Box>
          <Box component="div" sx={{ paddingLeft:{xs:"2rem"},display: 'flex', justifyContent:'space-between',alignItems:'center', gap: 2 }}>
            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
              <InstallAppButton size="small" />
            </Box>
            <Typography variant='h5' sx={{
                color:"var(--navbar-text)",
                fontFamily: "Roboto",
                fontSize: {xs:"12px",md:"14px"},
                fontStyle: "normal",
                fontWeight: "400 !important",
                lineHeight:"150%"
                }} >
                {props.userName}
            </Typography>

            <Button aria-label="Open account menu" data-testid="account-dropdown" sx={{minWidth:{xs:"40px"}}} onClick={handleClick} aria-controls={open ? 'account-menu' : undefined}
              aria-haspopup="true"
              aria-expanded={open ? 'true' : undefined}>
              <img className="navbar-arrow" src={ExpandMoreFilled} alt='ExpandMoreFilled'></img>
            </Button>

            <Menu
              className="navbar"
              anchorEl={anchorEl}
              id="account-menu"
              open={open}
              onClose={handleClose}
              onClick={handleClose}
              PaperProps={{
                elevation: 0,
                sx: {
                  overflow: 'visible',
                  filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                  mt: 1.5,
                  backgroundColor: 'var(--navbar-dropdown-bg)',
                  color: 'var(--navbar-dropdown-text)',
                  '& .MuiAvatar-root': {
                    width: 32,
                    height: 32,
                    ml: -0.5,
                    mr: 1,
                  },
                  '& .MuiMenuItem-root:hover': {
                    backgroundColor: 'var(--navbar-dropdown-hover)',
                  },
                  '& .MuiDivider-root': {
                    borderColor: 'var(--navbar-dropdown-divider)',
                  },
                  '&:before': {
                    content: '""',
                    display: 'block',
                    position: 'absolute',
                    top: 0,
                    right: 14,
                    width: 10,
                    height: 10,
                    bgcolor: 'var(--navbar-dropdown-bg)',
                    transform: 'translateY(-50%) rotate(45deg)',
                    zIndex: 0,
                  },
                },
              }}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
            {/* Will be commented out until new features are added! */}
              <MenuItem  onClick={() => {
                props.setNewTab("UserAccount");
              }}>
                <Avatar /> My account
              </MenuItem>

              <Divider />

              <MenuItem  
                onClick={() => window.open('https://rubricapp.atlassian.net/servicedesk/customer/portal/1', '_blank')
                }>
                Support Center
              </MenuItem>

              <Divider />

              <MenuItem  onClick={() => {
                props.setNewTab("PrivacyPolicy");
              }}>
                Privacy Policy
              </MenuItem>

              <Divider />

              <MenuItem  onClick={() => {
                props.setNewTab("Settings");
              }}>
                <Settings sx={{ mr: 1 }} />
                Settings
              </MenuItem>

              <Divider />

              {props.isAdmin &&
                <>
                  <MenuItem onClick={() => {
                    props.setNewTab("MyNotifications");
                  }}>
                    <NotificationsIcon sx={{ mr: 1 }} />
                    My Notifications
                  </MenuItem>

                  <Divider />
                </>
              }

              {/* <MenuItem onClick={handleClose}>
                <ListItemIcon>
                  <Settings fontSize="small" />
                </ListItemIcon>
                Settings
              </MenuItem> */}
              <Logout logout={props.logout}/>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>
    </Box>
  );
}