import type { NavigatorScreenParams } from '@react-navigation/native';

export type ModuleKey = 'Finance' | 'Inventory' | 'Employees' | 'AI Assistant';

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
  ModulePlaceholder: {
    section: ModuleKey;
  };
  Settings: undefined;
};
