// {3/4}나 {□/6}를 분수 모양으로 바꿉니다.
function format(text) {
  return text.replace(/\{(\d+|□)\/(\d+|□)\}/g,
    '<span class="frac" role="img" aria-label="$2분의 $1"><span>$1</span><span>$2</span></span>');
}
