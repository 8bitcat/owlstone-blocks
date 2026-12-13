# Varianten för bygget i WSL (kopierat från mobilfabriken/ios-linux, 2026-12-13). Owlstone Blocks har bara en variant.
#   . ios-linux/variant.sh [owlstone]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-owlstone}
case "$VARIANT" in
  owlstone) APPNAMN=Owlstone; BUNDLE=io.eightbitcat.owlstone; APPID=6846871374; NAMN="Owlstone Blocks"; SCHEMA=owlstone ;;
  *) echo "okänd variant «$VARIANT» (owlstone)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
