package responses

type RecordSuggestionsResponse struct {
	Descriptions    []string `json:"descriptions"`
	Places          []string `json:"places"`
	PaymentMethodID *uint    `json:"paymentMethodId"`
}

type UsualRecordResponse struct {
	CategoryID      uint    `json:"categoryId"`
	PaymentMethodID uint    `json:"paymentMethodId"`
	Place           *string `json:"place"`
	Description     *string `json:"description"`
}
