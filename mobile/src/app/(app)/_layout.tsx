import { Drawer, DrawerContentScrollView, DrawerItem } from 'expo-router/drawer';
import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { useAuth } from '@/lib/auth';
import { theme } from '@/constants/theme';

function AppDrawerContent(props: any) {
  const router = useRouter();
  const { logout } = useAuth();

  return (
    <DrawerContentScrollView {...props}>
      <DrawerItem label="Dashboard" onPress={() => router.push('/dashboard')} />
      <Text style={{ marginHorizontal: 16, marginTop: 12, marginBottom: 4, color: theme.accent, fontWeight: '700', letterSpacing: 0.4 }}>
        FINANCEIRO
      </Text>
      <DrawerItem label="Contas" onPress={() => router.push('/accounts')} />
      <DrawerItem label="Categorias" onPress={() => router.push('/categories')} />
      <DrawerItem label="Transações" onPress={() => router.push('/transactions')} />
      <DrawerItem label="Saldos financeiros" onPress={() => router.push('/saldos')} />
      <DrawerItem label="Migrações" onPress={() => router.push('/migracoes')} />
      <DrawerItem
        label="Sair"
        onPress={async () => {
          await logout();
          router.replace('/login');
        }}
      />
    </DrawerContentScrollView>
  );
}

export default function AppLayout() {
  return (
    <Drawer
      drawerContent={(props) => <AppDrawerContent {...props} />}
      screenOptions={{
        headerTintColor: theme.brand,
        headerStyle: { backgroundColor: theme.surface },
        headerTitleStyle: { color: theme.brand, fontWeight: '700' },
        drawerActiveTintColor: theme.brandDark,
        drawerActiveBackgroundColor: '#f3f6fb',
        drawerInactiveTintColor: theme.text,
        sceneStyle: { backgroundColor: theme.background },
      }}
    >
      <Drawer.Screen name="dashboard" options={{ title: 'Dashboard' }} />
      <Drawer.Screen name="accounts" options={{ title: 'Contas' }} />
      <Drawer.Screen name="categories" options={{ title: 'Categorias' }} />
      <Drawer.Screen name="transactions" options={{ title: 'Transações' }} />
      <Drawer.Screen name="saldos" options={{ title: 'Saldos financeiros' }} />
      <Drawer.Screen name="migracoes" options={{ title: 'Migrações' }} />
    </Drawer>
  );
}
