-- Somente leitura. Execute no banco de desenvolvimento confirmado.
-- Duplicatas exatas: preserve todos os IDs até reconciliar as relações de revisão.
SELECT LOWER(TRIM(nome)) AS palavra, LOWER(TRIM(traducao)) AS traducao_normalizada,
       dificuldade, categoria, COALESCE(TRIM(exemplo),'') AS exemplo_normalizado,
       COUNT(*) AS quantidade, GROUP_CONCAT(idWord ORDER BY idWord) AS ids
FROM word
GROUP BY LOWER(TRIM(nome)), LOWER(TRIM(traducao)), dificuldade, categoria, COALESCE(TRIM(exemplo),'')
HAVING COUNT(*) > 1;

-- Conteúdo incompleto para revisão manual.
SELECT idWord,nome,traducao,dificuldade,categoria,exemplo
FROM word
WHERE NULLIF(TRIM(nome),'') IS NULL OR NULLIF(TRIM(traducao),'') IS NULL
   OR NULLIF(TRIM(exemplo),'') IS NULL;
