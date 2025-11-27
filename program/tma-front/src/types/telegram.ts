export interface TelegramWebApps {
    WebApp: {
      initData: string;
      initDataUnsafe: {
        user?: {
          id: number;
          first_name: string;
          last_name?: string;
          username?: string;
        };
      };
      expand: () => void;
      requestFullscreen: () => void;
      isExpanded(): Boolean;
      setBackgroundColor: (color: string) => void;
      disableVerticalSwipes: () => void;
      setHeaderColor: (color: string) => void;	
    };
  }
  
  declare global {
    interface Window {
      Telegram: TelegramWebApps;
    }
  }