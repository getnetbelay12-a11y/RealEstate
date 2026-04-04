import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';

import DashboardScreen from '../screens/DashboardScreen';
import AuthScreen from '../screens/AuthScreen';
import PropertyListScreen from '../screens/PropertyListScreen';
import PropertyDetailScreen from '../screens/PropertyDetailScreen';
import PropertyFormScreen from '../screens/PropertyFormScreen';
import LeadsScreen from '../screens/LeadsScreen';
import LeadFormScreen from '../screens/LeadFormScreen';
import InquiryListScreen from '../screens/InquiryListScreen';
import TransactionsScreen, { CommissionsScreen } from '../screens/TransactionsScreen';
import { useAuthStore } from '../context/store';
import { colors } from '../utils/theme';

const RootStack = createNativeStackNavigator();
const PropertyStack = createNativeStackNavigator();
const LeadStack = createNativeStackNavigator();
const TransactionStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TabIcon = ({ shortLabel, label, focused }) => (
  <View style={styles.tabIcon}>
    <Text style={[styles.icon, focused && styles.iconFocused]}>{shortLabel}</Text>
    <Text style={[styles.label, focused && styles.labelFocused]}>{label}</Text>
  </View>
);

const PropertyStackNavigator = () => (
  <PropertyStack.Navigator>
    <PropertyStack.Screen name="PropertyList" component={PropertyListScreen} options={{ headerShown: false }} />
    <PropertyStack.Screen name="PropertyDetail" component={PropertyDetailScreen} options={{ title: 'Property details' }} />
    <PropertyStack.Screen name="PropertyForm" component={PropertyFormScreen} options={{ title: 'Add property' }} />
  </PropertyStack.Navigator>
);

const LeadStackNavigator = () => (
  <LeadStack.Navigator>
    <LeadStack.Screen name="LeadList" component={LeadsScreen} options={{ headerShown: false }} />
    <LeadStack.Screen name="LeadForm" component={LeadFormScreen} options={{ title: 'Add lead' }} />
    <LeadStack.Screen name="Inquiries" component={InquiryListScreen} options={{ title: 'Inquiries' }} />
  </LeadStack.Navigator>
);

const TransactionStackNavigator = () => (
  <TransactionStack.Navigator>
    <TransactionStack.Screen name="TransactionList" component={TransactionsScreen} options={{ headerShown: false }} />
    <TransactionStack.Screen name="Commissions" component={CommissionsScreen} options={{ title: 'Commissions' }} />
  </TransactionStack.Navigator>
);

const MainTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarStyle: styles.tabBar,
      tabBarShowLabel: false,
    }}
  >
    <Tab.Screen
      name="Dashboard"
      component={DashboardScreen}
      options={{ tabBarIcon: ({ focused }) => <TabIcon shortLabel="DB" label="Dashboard" focused={focused} /> }}
    />
    <Tab.Screen
      name="Properties"
      component={PropertyStackNavigator}
      options={{ tabBarIcon: ({ focused }) => <TabIcon shortLabel="PR" label="Properties" focused={focused} /> }}
    />
    <Tab.Screen
      name="Leads"
      component={LeadStackNavigator}
      options={{ tabBarIcon: ({ focused }) => <TabIcon shortLabel="LD" label="Leads" focused={focused} /> }}
    />
    <Tab.Screen
      name="Transactions"
      component={TransactionStackNavigator}
      options={{ tabBarIcon: ({ focused }) => <TabIcon shortLabel="TX" label="Deals" focused={focused} /> }}
    />
  </Tab.Navigator>
);

export const AppNavigator = () => {
  const token = useAuthStore((state) => state.token);

  return (
    <NavigationContainer>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {token ? (
          <RootStack.Screen name="MainTabs" component={MainTabs} />
        ) : (
          <RootStack.Screen name="Auth" component={AuthScreen} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    height: 72,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: colors.textSecondary,
  },
  iconFocused: {
    color: colors.primary,
  },
  label: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
  labelFocused: {
    color: colors.primary,
    fontWeight: '600',
  },
});

export default AppNavigator;
