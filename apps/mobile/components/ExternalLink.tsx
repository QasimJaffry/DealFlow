import { Link, type ExternalPathString } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React from 'react';
import { Platform } from 'react-native';

export function ExternalLink(
  props: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: ExternalPathString }
) {
  return (
    <Link
      target="_blank"
      {...props}
      href={props.href}
      onPress={(e) => {
        if (Platform.OS !== 'web') {
          if ('preventDefault' in e && typeof e.preventDefault === 'function') {
            e.preventDefault();
          }
          WebBrowser.openBrowserAsync(props.href);
        }
      }}
    />
  );
}
