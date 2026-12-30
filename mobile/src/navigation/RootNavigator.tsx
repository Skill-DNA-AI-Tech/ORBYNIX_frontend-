import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth/AuthContext';
import {
  CustomersIcon,
  HomeIcon,
  MoreIcon,
  TasksIcon,
  WorkspaceIcon,
} from '@/components/AppIcons';
import { TopInsetHandledContext } from '@/components/Ui';
import { UpdateBanner } from '@/components/UpdateBanner';
import { LoginScreen } from '@/screens/LoginScreen';
import { OverviewScreen } from '@/screens/OverviewScreen';
import { WorkspaceScreen } from '@/screens/WorkspaceScreen';
import { ChannelMessagesScreen } from '@/screens/ChannelMessagesScreen';
import { CustomersScreen } from '@/screens/CustomersScreen';
import { TasksScreen } from '@/screens/TasksScreen';
import { CalendarScreen } from '@/screens/CalendarScreen';
import { DefectsScreen } from '@/screens/DefectsScreen';
import { TeamScreen } from '@/screens/TeamScreen';
import { InboxScreen } from '@/screens/InboxScreen';
import { GlobalSearchScreen } from '@/screens/GlobalSearchScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';
import { MoreMenuScreen } from '@/screens/MoreMenuScreen';
import type { MainTabParamList, RootStackParamList } from '@/types/navigation';
import { colors } from '@/theme/tokens';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  const insets = useSafeAreaInsets();
  const { canAccess } = useAuth();

  const showWorkspace = canAccess('connect_chat', 'view');
  const showCustomers = canAccess('customers_crm', 'view');
  const showTasks = canAccess('projects_tasks', 'view');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.surface }}>
      <TopInsetHandledContext.Provider value={true}>
        <View style={{ flex: 1, backgroundColor: colors.canvas }}>
          <UpdateBanner />
          <Tab.Navigator
            backBehavior="firstRoute"
            screenOptions={{
              headerShown: false,
              tabBarActiveTintColor: colors.electric,
              tabBarInactiveTintColor: colors.textMuted,
              tabBarLabelStyle: {
                fontSize: 10,
                fontWeight: '700',
                marginTop: 2,
              },
              tabBarStyle: {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                borderTopWidth: 1,
                height: 60 + Math.max(insets.bottom, 6),
                paddingTop: 8,
                paddingBottom: Math.max(insets.bottom, 8),
              },
            }}
          >
            <Tab.Screen
              name="Overview"
              component={OverviewScreen}
              options={{
                tabBarIcon: ({ color }) => <HomeIcon color={color} size={20} />,
              }}
            />
            {showWorkspace ? (
              <Tab.Screen
                name="Workspace"
                component={WorkspaceScreen}
                options={{
                  tabBarIcon: ({ color }) => <WorkspaceIcon color={color} size={20} />,
                }}
              />
            ) : null}
            {showCustomers ? (
              <Tab.Screen
                name="Customers"
                component={CustomersScreen}
                options={{
                  tabBarIcon: ({ color }) => <CustomersIcon color={color} size={20} />,
                }}
              />
            ) : null}
            {showTasks ? (
              <Tab.Screen
                name="Tasks"
                component={TasksScreen}
                options={{
                  tabBarIcon: ({ color }) => <TasksIcon color={color} size={20} />,
                }}
              />
            ) : null}
            <Tab.Screen
              name="More"
              component={MoreMenuScreen}
              options={{
                tabBarIcon: ({ color }) => <MoreIcon color={color} size={20} />,
              }}
            />
          </Tab.Navigator>
        </View>
      </TopInsetHandledContext.Provider>
    </SafeAreaView>
  );
}

export function RootNavigator() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.ink,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={colors.electric} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {!session ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="ChannelMessages" component={ChannelMessagesScreen} />
            <Stack.Screen name="Calendar" component={CalendarScreen} />
            <Stack.Screen name="Defects" component={DefectsScreen} />
            <Stack.Screen name="Team" component={TeamScreen} />
            <Stack.Screen name="Inbox" component={InboxScreen} />
            <Stack.Screen name="GlobalSearch" component={GlobalSearchScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
