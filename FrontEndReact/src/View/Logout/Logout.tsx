import { Component } from 'react';
import Cookies from 'universal-cookie';
import { apiUrl } from '../../App';
import { MenuItem, ListItemIcon} from '@mui/material';
import LogoutIcon from '@mui/icons-material/Logout';
import { unsubscribeFromPushNotifications, getExistingPushSubscription } from '../../utils/pushNotifications';

interface LogoutProps {
    logout: () => void;
}

// How long logout waits for the push-unsubscribe cleanup before giving up
// on it and proceeding anyway -- see handleLogout().
const PUSH_CLEANUP_TIMEOUT_MS = 3000;

class Logout extends Component<LogoutProps> {
    constructor(props: LogoutProps) {
        super(props);

        this.handleLogout = this.handleLogout.bind(this);
    }

    handleLogout() {
        const cookies: Cookies = new Cookies();

        const accessToken : string|undefined = cookies.get('access_token');
        const refreshToken: string|undefined = cookies.get('refresh_token');
        const userId: number|undefined = cookies.get('user')?.['user_id'] ?? undefined;

        // A browser's push subscription is shared across whoever logs into it,
        // not tied to one account -- without this, the next person to log in
        // on this device would see the toggle as already "on" while pushes
        // kept going to the account that originally subscribed. Needs the
        // still-valid auth cookies, so this must finish (or time out) BEFORE
        // /logout runs below, which invalidates the session those cookies
        // depend on. The *entire* sequence below -- the server-side delete
        // attempt AND the forced local unsubscribe -- is bounded by one
        // shared timeout, not just the first half of it: chaining a second,
        // unbounded step (getExistingPushSubscription() awaits
        // navigator.serviceWorker.ready, which can hang forever) after only
        // the first part was time-bounded would let logout stall
        // indefinitely again if no worker ever becomes ready.
        const cleanup = (async () => {
            await unsubscribeFromPushNotifications().catch(() => {});
            // unsubscribeFromPushNotifications() only unsubscribes locally
            // after a confirmed server-side delete, so a failed attempt
            // above can leave the browser still subscribed. Logout needs
            // that guaranteed regardless of how the server call went --
            // otherwise the next person on a shared device keeps receiving
            // the previous account's notifications -- so force it here too
            // (a no-op if it already succeeded above).
            const subscription = await getExistingPushSubscription();
            await subscription?.unsubscribe();
        })().catch(() => {});
        const cleanupTimeout = new Promise<void>((resolve) => {
            setTimeout(resolve, PUSH_CLEANUP_TIMEOUT_MS);
        });

        Promise.race([cleanup, cleanupTimeout])
            .finally(() => {
                fetch(
                    apiUrl + `/logout?user_id=${userId}`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            // No-op outside ngrok's free tier; skips its anti-abuse
                            // interstitial during real-device testing over a tunnel.
                            "ngrok-skip-browser-warning": "true",
                        },
                        body: JSON.stringify({
                            access_token: accessToken,
                            refresh_token: refreshToken,
                        }),
                    }
                ).finally(() => {
                    cookies.remove('access_token');
                    cookies.remove('refresh_token');
                    cookies.remove('user');

                    this.props.logout();
                });
            });
    }

    render() {
        return(
            <MenuItem data-testid='logout-button' onClick={this.handleLogout}>
                <ListItemIcon>
                    <LogoutIcon sx={{color:"#757575"}} fontSize="small" />
                </ListItemIcon>
                Log Out
            </MenuItem>
        )
    }
}

export default Logout;