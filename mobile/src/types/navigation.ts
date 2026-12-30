import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Overview: undefined;
  Workspace: undefined;
  Customers: undefined;
  Tasks: undefined;
  More: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  ChannelMessages: {
    channelId: string;
    channelName: string;
    channelType: string;
    description?: string | null;
  };
  Calendar: undefined;
  Defects: undefined;
  Team: undefined;
  Inbox: undefined;
  GlobalSearch: undefined;
  Settings: undefined;
};
