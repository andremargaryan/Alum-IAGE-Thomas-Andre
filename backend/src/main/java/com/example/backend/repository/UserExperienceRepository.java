package com.example.backend.repository;

import com.example.backend.entity.UserExperience;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;

public interface UserExperienceRepository extends JpaRepository<UserExperience, Integer> {

    List<UserExperience> findByUserIdOrderByAnneeDebutDescIdDesc(Integer userId);

    List<UserExperience> findByUserIdInOrderByAnneeDebutDescIdDesc(Collection<Integer> userIds);

    @Modifying
    @Query("DELETE FROM UserExperience e WHERE e.user.id = :userId")
    void deleteByUserId(Integer userId);

    @Query("SELECT DISTINCT e.poste FROM UserExperience e ORDER BY e.poste ASC")
    List<String> findDistinctPostes();

    @Query("SELECT DISTINCT e.entreprise FROM UserExperience e ORDER BY e.entreprise ASC")
    List<String> findDistinctEntreprises();
}
