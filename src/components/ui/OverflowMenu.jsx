import React, { useState, useRef } from 'react';
import { View, Modal, TouchableWithoutFeedback, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { COLORS, SHADOWS, RADIUS } from '../../constants/theme';

const OverflowMenu = ({ triggerIcon, children }) => {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, right: 0, opacity: 0 });
  const triggerRef = useRef(null);

  const handleOpen = () => {
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      const { width: screenWidth } = Dimensions.get('window');
      let top = y + height - 8; // Slight overlap
      let right = screenWidth - x - width - 8;
      setPosition({ top, right, opacity: 0 }); // Hide initially until layout measures height
      setVisible(true);
    });
  };

  const handleClose = () => {
    setVisible(false);
  };

  return (
    <>
      <TouchableOpacity 
        ref={triggerRef}
        onPress={handleOpen} 
        style={styles.trigger}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        {triggerIcon}
      </TouchableOpacity>
      
      {visible && (
        <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
          <TouchableWithoutFeedback onPress={handleClose}>
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>
          <View 
            style={[
              styles.menu, 
              { top: position.top, right: position.right, opacity: position.opacity }
            ]}
            onLayout={(e) => {
              const menuHeight = e.nativeEvent.layout.height;
              const { height: screenHeight } = Dimensions.get('window');
              
              if (position.top + menuHeight > screenHeight - 60) {
                 triggerRef.current?.measureInWindow((x, y, width, height) => {
                   setPosition(prev => ({ ...prev, top: y - menuHeight - 8, opacity: 1 }));
                 });
              } else {
                 setPosition(prev => ({ ...prev, opacity: 1 }));
              }
            }}
          >
            {React.Children.map(children, child => {
              if (React.isValidElement(child) && child.props.onPress) {
                return React.cloneElement(child, {
                  onPress: () => {
                    handleClose();
                    // Add a delay to allow the OverflowMenu Modal to close 
                    // before another Modal (like Share or Delete) tries to open.
                    // This fixes the Android Modal conflict bug.
                    setTimeout(() => {
                      child.props.onPress();
                    }, 100);
                  }
                });
              }
              return child;
            })}
          </View>
        </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  trigger: {
    padding: 4,
  },
  overlay: {
    flex: 1,
  },
  menu: {
    position: 'absolute',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    paddingVertical: 8,
    minWidth: 160,
    ...SHADOWS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    elevation: 8,
  }
});

export default OverflowMenu;
