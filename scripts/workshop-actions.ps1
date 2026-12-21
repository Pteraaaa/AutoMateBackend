# Aksi sisi bengkel untuk menguji alur reservasi dan chat (aplikasi belum punya layar bengkel).
# Contoh (jalankan di folder C:\AutoMateBackend, backend harus menyala):
#   .\scripts\workshop-actions.ps1 bookings
#   .\scripts\workshop-actions.ps1 confirm -Id 5
#   .\scripts\workshop-actions.ps1 start -Id 5
#   .\scripts\workshop-actions.ps1 complete -Id 5
#   .\scripts\workshop-actions.ps1 chats
#   .\scripts\workshop-actions.ps1 reply -Id 3 -Text "Mobil sudah kami cek ya"
#   .\scripts\workshop-actions.ps1 estimate -Id 3 -Title "Ganti kampas rem" -Price 450000
# Ganti bengkel dengan -Email (mis. auto2000@automate.test). Password seed: workshop123
param(
  [Parameter(Mandatory = $true)][ValidateSet('bookings', 'confirm', 'reject', 'start', 'complete', 'chats', 'reply', 'estimate')][string]$Action,
  [int]$Id = 0,
  [string]$Text = '',
  [string]$Title = '',
  [int]$Price = 0,
  [string]$Email = 'bosch@automate.test',
  [string]$Password = 'workshop123',
  [string]$Base = 'http://localhost:3001'
)

$login = Invoke-RestMethod -Method Post -Uri "$Base/auth/login" -ContentType 'application/json' `
  -Body (@{ email = $Email; password = $Password } | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($login.access_token)" }

function Send($method, $path, $body) {
  if ($null -ne $body) {
    Invoke-RestMethod -Method $method -Uri "$Base$path" -Headers $headers -ContentType 'application/json' -Body ($body | ConvertTo-Json)
  } else {
    Invoke-RestMethod -Method $method -Uri "$Base$path" -Headers $headers
  }
}

switch ($Action) {
  'bookings' {
    Send Get '/workshops/me/bookings' $null | ForEach-Object { "{0,4}  {1,-12}  {2}" -f $_.id, $_.status, $_.appointmentAt }
  }
  { $_ -in 'confirm', 'reject', 'start', 'complete' } {
    if ($Id -le 0) { throw 'Isi -Id dengan nomor reservasi' }
    $r = Send Patch "/workshops/me/bookings/$Id/$Action" $null
    "Reservasi $($r.id) sekarang berstatus $($r.status)"
  }
  'chats' {
    Send Get '/chat/workshop/conversations' $null | ForEach-Object { "{0,4}  {1}  ({2})  {3}" -f $_.id, $_.customer, $_.customerEmail, $_.lastMessage }
  }
  'reply' {
    if ($Id -le 0 -or $Text -eq '') { throw 'Isi -Id (nomor percakapan) dan -Text' }
    Send Post "/chat/conversations/$Id/messages" @{ text = $Text } | Out-Null
    'Balasan terkirim'
  }
  'estimate' {
    if ($Id -le 0 -or $Title -eq '' -or $Price -le 0) { throw 'Isi -Id (nomor percakapan), -Title, dan -Price' }
    Send Post "/chat/conversations/$Id/estimates" @{ title = $Title; description = 'Estimasi tambahan dari bengkel'; note = 'Harga dapat berubah setelah pemeriksaan'; price = $Price } | Out-Null
    'Estimasi terkirim'
  }
}
