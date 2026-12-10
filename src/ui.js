import { Text, View } from 'react-native';

export const G = '#00C16E';

export const Header = ({ title }) => (
  <View style={{ backgroundColor: G, paddingTop: 48, paddingBottom: 18, alignItems: 'center' }}>
    <Text style={{ color: '#fff', fontSize: 26, fontWeight: '600' }}>{title}</Text>
  </View>
);
