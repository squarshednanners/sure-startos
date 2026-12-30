# The account named by ADMIN_EMAIL, or the main admin when it is blank.
def startos_user
  email = ENV["ADMIN_EMAIL"].to_s.strip.downcase
  user = email.empty? ? User.super_admin.where(active: true).order(:created_at).first : User.find_by(email: email)
  return user if user

  puts "STARTOS_ERROR=no-account"
  exit
end
