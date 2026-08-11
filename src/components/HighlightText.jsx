import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';

const HighlightText = ({ text, query, style, highlightStyle }) => {
  if (!query || !text) return <Text style={style}>{text}</Text>;

  // Escape regex characters from query
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escapedQuery})`, 'gi');
  
  const parts = text.split(regex);

  return (
    <Text style={style}>
      {parts.map((part, index) => {
        if (part.toLowerCase() === query.toLowerCase()) {
          return (
            <Text key={index} style={[styles.highlight, highlightStyle]}>
              {part}
            </Text>
          );
        }
        return <Text key={index}>{part}</Text>;
      })}
    </Text>
  );
};

const styles = StyleSheet.create({
  highlight: {
    backgroundColor: COLORS.indigo,
    color: COLORS.white,
  },
});

export default HighlightText;
