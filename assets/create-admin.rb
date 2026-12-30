# Creates the first account (the super admin). Does nothing if any account
# exists, so it is safe to run again.
email = ENV.fetch("ADMIN_EMAIL")
password = ENV.fetch("ADMIN_PASSWORD")

User.transaction do
  User.lock_first_user_role!
  next if User.exists?

  User.create!(email: email, password: password, family: Family.new, role: User.role_for_new_family_creator)
end
