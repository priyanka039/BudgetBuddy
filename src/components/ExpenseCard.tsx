import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Expense, Category } from '../models/schema';

interface ExpenseCardProps {
  item: Expense & { items?: string[] };
  categories: Category[];
  onPress?: () => void;
}

export default function ExpenseCard({ item, categories, onPress }: ExpenseCardProps) {
  const date = new Date(item.date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  const category = categories.find(c => c.id === item.categoryId);
  const categoryColor = category?.color || '#9ca3af';

  return (
    <TouchableOpacity 
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.cardContent}>
        {/* Left Section - Icon/Image */}
        <View style={styles.leftSection}>
          {item.receiptUri ? (
            <Image 
              source={{ uri: item.receiptUri }} 
              style={styles.thumbnail}
            />
          ) : (
            <LinearGradient
              colors={[categoryColor + '40', categoryColor + '20']}
              style={styles.iconContainer}
            >
              <Text style={styles.iconText}>
                {item.source === 'ocr' ? '📸' : '✏️'}
              </Text>
            </LinearGradient>
          )}
        </View>

        {/* Center Section - Details */}
        <View style={styles.centerSection}>
          <View style={styles.topRow}>
            <Text style={styles.amount}>
              ₹{Number(item.amount ?? 0).toFixed(2)}
            </Text>
            {item.source === 'ocr' && (
              <View style={styles.ocrBadge}>
                <Text style={styles.ocrBadgeText}>OCR</Text>
              </View>
            )}
          </View>

          <Text style={styles.merchant} numberOfLines={1}>
            {item.merchant || 'No merchant'}
          </Text>

          <View style={styles.bottomRow}>
            <Text style={styles.date}>{date}</Text>
            {category && (
              <View style={[styles.categoryBadge, { backgroundColor: categoryColor + '20' }]}>
                <View style={[styles.categoryDot, { backgroundColor: categoryColor }]} />
                <Text style={[styles.categoryText, { color: categoryColor }]}>
                  {category.name}
                </Text>
              </View>
            )}
          </View>

          {item.items && item.items.length > 0 && (
            <View style={styles.itemsPreview}>
              <Text style={styles.itemsIcon}>🛒</Text>
              <Text style={styles.itemsText} numberOfLines={1}>
                {item.items.length} item{item.items.length > 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Accent Border */}
      <View style={[styles.accentBorder, { backgroundColor: categoryColor }]} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'row',
    padding: 16,
  },
  leftSection: {
    marginRight: 14,
    justifyContent: 'center',
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 32,
  },
  centerSection: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  amount: {
    fontWeight: '800',
    fontSize: 22,
    color: '#1a1a2e',
    letterSpacing: -0.5,
  },
  ocrBadge: {
    backgroundColor: '#667eea',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ocrBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  merchant: {
    color: '#374151',
    fontSize: 16,
    marginBottom: 8,
    fontWeight: '600',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  date: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '500',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '700',
  },
  itemsPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  itemsIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  itemsText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
    flex: 1,
  },
  accentBorder: {
    height: 4,
    width: '100%',
  },
});










// // src/components/ExpenseCard.tsx
// import React from 'react';
// import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
// import type { Expense, Category } from '../models/schema';

// interface ExpenseCardProps {
//   item: Expense & { items?: string[] };
//   categories: Category[];
//   onPress?: () => void;
// }

// export default function ExpenseCard({ item, categories, onPress }: ExpenseCardProps) {
//   const date = new Date(item.date).toLocaleDateString('en-IN', {
//     day: '2-digit',
//     month: 'short',
//     year: 'numeric'
//   });

//   const category = categories.find(c => c.id === item.categoryId);
//   const categoryColor = category?.color || '#999';

//   return (
//     <TouchableOpacity 
//       style={styles.card}
//       onPress={onPress}
//       activeOpacity={0.7}
//     >
//       <View style={styles.leftSection}>
//         {item.receiptUri && (
//           <Image 
//             source={{ uri: item.receiptUri }} 
//             style={styles.thumbnail}
//           />
//         )}
//         {!item.receiptUri && (
//           <View style={[styles.iconPlaceholder, { backgroundColor: categoryColor + '20' }]}>
//             <Text style={styles.iconText}>
//               {item.source === 'ocr' ? '📷' : '✏️'}
//             </Text>
//           </View>
//         )}
//       </View>

//       <View style={styles.content}>
//         <View style={styles.row}>
//   <Text style={styles.amount}>
//     ₹{Number(item.amount ?? 0).toFixed(2)}
//   </Text>

//   {item.source === 'ocr' && (
//     <View style={styles.badge}>
//       <Text style={styles.badgeText}>OCR</Text>
//     </View>
//   )}
// </View>


//         <Text style={styles.merchant} numberOfLines={1}>
//           {item.merchant || 'No merchant'}
//         </Text>

//         <View style={styles.footer}>
//           <Text style={styles.date}>{date}</Text>
//           {category && (
//             <View style={styles.categoryBadge}>
//               <View style={[styles.categoryDot, { backgroundColor: categoryColor }]} />
//               <Text style={styles.categoryText}>{category.name}</Text>
//             </View>
//           )}
//         </View>

//         {item.items && item.items.length > 0 && (
//           <View style={styles.itemsPreview}>
//             <Text style={styles.itemsText} numberOfLines={1}>
//               {item.items.length} item{item.items.length > 1 ? 's' : ''}: {item.items[0]}
//               {item.items.length > 1 ? '...' : ''}
//             </Text>
//           </View>
//         )}
//       </View>
//     </TouchableOpacity>
//   );
// }

// const styles = StyleSheet.create({
//   card: {
//     backgroundColor: '#fff',
//     padding: 14,
//     marginVertical: 6,
//     borderRadius: 12,
//     shadowColor: '#000',
//     shadowOpacity: 0.08,
//     shadowRadius: 8,
//     shadowOffset: { width: 0, height: 2 },
//     elevation: 3,
//     flexDirection: 'row'
//   },
//   leftSection: {
//     marginRight: 12,
//     justifyContent: 'center'
//   },
//   thumbnail: {
//     width: 60,
//     height: 60,
//     borderRadius: 8,
//     backgroundColor: '#f0f0f0'
//   },
//   iconPlaceholder: {
//     width: 60,
//     height: 60,
//     borderRadius: 8,
//     justifyContent: 'center',
//     alignItems: 'center'
//   },
//   iconText: {
//     fontSize: 28
//   },
//   content: {
//     flex: 1
//   },
//   row: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 4
//   },
//   amount: {
//     fontWeight: '700',
//     fontSize: 20,
//     color: '#1a1a1a'
//   },
//   badge: {
//     backgroundColor: '#2f86eb',
//     paddingHorizontal: 8,
//     paddingVertical: 2,
//     borderRadius: 4
//   },
//   badgeText: {
//     color: '#fff',
//     fontSize: 10,
//     fontWeight: '600'
//   },
//   merchant: {
//     color: '#444',
//     fontSize: 16,
//     marginBottom: 8,
//     fontWeight: '500'
//   },
//   footer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between'
//   },
//   date: {
//     color: '#999',
//     fontSize: 13
//   },
//   categoryBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#f5f5f5',
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 12
//   },
//   categoryDot: {
//     width: 8,
//     height: 8,
//     borderRadius: 4,
//     marginRight: 4
//   },
//   categoryText: {
//     fontSize: 12,
//     color: '#666',
//     fontWeight: '500'
//   },
//   itemsPreview: {
//     marginTop: 8,
//     paddingTop: 8,
//     borderTopWidth: 1,
//     borderTopColor: '#f0f0f0'
//   },
//   itemsText: {
//     fontSize: 12,
//     color: '#666',
//     fontStyle: 'italic'
//   }
// });