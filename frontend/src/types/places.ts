export interface PlaceStatItem {
  place: string;
  recordCount: number;
  totalAmount: number;
}

export interface PlaceStatistics {
  currency: string;
  totalAmount: number;
  places: PlaceStatItem[];
  withoutPlace: Omit<PlaceStatItem, 'place'>;
}

/** What the user usually fills in for a new record in a category. */
export interface RecordSuggestions {
  descriptions: string[];
  places: string[];
  paymentMethodId: number | null;
}

/** Something the user records again and again. */
export interface UsualRecord {
  categoryId: number;
  paymentMethodId: number;
  place: string | null;
  description: string | null;
}
