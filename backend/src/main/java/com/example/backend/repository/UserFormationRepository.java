package com.example.backend.repository;

import com.example.backend.entity.UserFormation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface UserFormationRepository extends JpaRepository<UserFormation, Integer> {

    List<UserFormation> findByUserIdOrderByAnneeDebutDescIdDesc(Integer userId);

    List<UserFormation> findByUserIdInOrderByAnneeDebutDescIdDesc(Collection<Integer> userIds);

    @Modifying
    @Query("DELETE FROM UserFormation f WHERE f.user.id = :userId")
    void deleteByUserId(Integer userId);

    @Query("SELECT DISTINCT f.intitule FROM UserFormation f ORDER BY f.intitule ASC")
    List<String> findDistinctIntitules();

    @Query("SELECT DISTINCT f.etablissement FROM UserFormation f ORDER BY f.etablissement ASC")
    List<String> findDistinctEtablissements();
}
