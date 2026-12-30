# Sure defaults to Twelve Data, which needs an API key. Uses Yahoo Finance
# instead, unless a provider was chosen or a Twelve Data key was entered.
chosen = Setting.where(var: %w[exchange_rate_provider securities_provider securities_providers]).exists?

unless chosen || Setting.twelve_data_api_key.present?
  Setting.exchange_rate_provider = "yahoo_finance"
  Setting.securities_providers = "yahoo_finance"
end

puts "STARTOS_OK=1"
