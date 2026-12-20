import { Text, View } from 'react-native';
import { T } from './theme';

export const G = '#00C16E';

export const Header = ({ title }) => (
  <View style={{ backgroundColor: T.g, paddingTop: 48, paddingBottom: 18, alignItems: 'center' }}>
    <Text style={{ color: '#fff', fontSize: 26, fontWeight: '600' }}>{title}</Text>
  </View>
);
